import * as vscode from 'vscode';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { execFileSync, execSync } from 'child_process';

interface CommitSuggestion {
	type: string;
	scope?: string;
	description: string;
	full: string;
}

interface ApiResponse {
	suggestions: CommitSuggestion[];
	error?: string;
}

interface GitRepository {
	inputBox: { value: string };
	diff(cached?: boolean): Promise<string>;
}

interface GitAPI {
	repositories: GitRepository[];
}

interface GitExtension {
	getAPI(version: 1): GitAPI;
}

const API_URL = 'https://commit-message-generator-one.vercel.app/api/generate';
const MAX_DIFF_LENGTH = 50000;

const GITIGNORE_ENTRIES = [
	'node_modules',
	'package-lock.json',
	'dist',
	'.env',
	'.env.local',
	'.DS_Store'
];

const typeEmoji: Record<string, string> = {
	feat: '✨',
	fix: '🐛',
	docs: '📝',
	refactor: '♻️',
	chore: '🔧',
	style: '💄',
	test: '✅',
	perf: '⚡'
};

export function activate(context: vscode.ExtensionContext): void {
	const disposable = vscode.commands.registerCommand(
		'commit-ai.generateCommitMessage',
		generateCommitMessage
	);
	context.subscriptions.push(disposable);

	const hotkeyDisposable = vscode.commands.registerCommand(
		'commit-ai.generateCommitMessageHotkey',
		generateCommitMessage
	);
	context.subscriptions.push(hotkeyDisposable);

	const statusBarItem = vscode.window.createStatusBarItem(
		vscode.StatusBarAlignment.Left,
		100
	);
	statusBarItem.text = '$(commit-ai-icon) commit-ai';
	statusBarItem.tooltip = 'AI yordamida commit message yaratish';
	statusBarItem.command = 'commit-ai.generateCommitMessage';
	statusBarItem.show();
	context.subscriptions.push(statusBarItem);
}

export function deactivate(): void {}

async function generateCommitMessage(): Promise<void> {
	try {
		await runGenerate();
	} catch (err) {
		const message = err instanceof Error ? err.message : String(err);
		vscode.window.showErrorMessage(`Kutilmagan xato: ${message}`);
	}
}

async function runGenerate(): Promise<void> {
	const workspacePath = vscode.workspace.workspaceFolders?.[0]?.uri.fsPath;
	if (!workspacePath) {
		vscode.window.showErrorMessage('❌ Loyiha papkasi topilmadi');
		return;
	}

	ensureGitignore(workspacePath);

	try {
		execSync('git rm -r --cached node_modules --ignore-unmatch', {
			cwd: workspacePath,
			stdio: 'pipe'
		});
		execSync('git rm --cached package-lock.json --ignore-unmatch', {
			cwd: workspacePath,
			stdio: 'pipe'
		});
	} catch {
		// ignore — cache da yo'q edi
	}

	const gitExtension = vscode.extensions.getExtension<GitExtension>('vscode.git')?.exports;
	if (!gitExtension) {
		vscode.window.showErrorMessage('❌ Git extension topilmadi');
		return;
	}

	const git = gitExtension.getAPI(1);
	const repo = git.repositories[0];
	if (!repo) {
		vscode.window.showErrorMessage('❌ Git repository topilmadi');
		return;
	}

	let diff = await resolveDiff(repo, workspacePath);
	if (!diff) {
		return;
	}

	if (diff.length > MAX_DIFF_LENGTH) {
		const answer = await vscode.window.showWarningMessage(
			"⚠️ O'zgarishlar juda katta. Baribir davom etasizmi?",
			'Ha',
			"Yo'q"
		);
		if (answer !== 'Ha') {
			return;
		}
		diff = diff.slice(0, MAX_DIFF_LENGTH);
	}

	const suggestions = await vscode.window.withProgress(
		{
			location: vscode.ProgressLocation.Notification,
			title: '🔍 Commit message yaratilmoqda...',
			cancellable: false
		},
		async () => fetchSuggestions(diff)
	);

	if (!suggestions) {
		return;
	}

	if (suggestions.length === 0) {
		vscode.window.showErrorMessage("❌ Commit message yaratib bo'lmadi");
		return;
	}

	type SuggestionItem = vscode.QuickPickItem & { full: string };
	const items: SuggestionItem[] = suggestions.map((s) => ({
		label: `${typeEmoji[s.type] ?? '📝'} ${s.full}`,
		description: s.type,
		full: s.full
	}));

	const selected = await vscode.window.showQuickPick(items, {
		placeHolder: 'Commit message tanlang...'
	});

	if (!selected) {
		return;
	}

	repo.inputBox.value = selected.full;
	vscode.window.showInformationMessage(`✅ Commit message tayyor: ${selected.full}`);
}

type StageAction = 'stage' | 'preview';
type StageQuickPickItem = vscode.QuickPickItem & { action: StageAction };

async function resolveDiff(repo: GitRepository, workspacePath: string): Promise<string | undefined> {
	let stagedDiff = (await safeRepoDiff(repo, true)).trim();
	if (stagedDiff.length === 0) {
		stagedDiff = runGitCommand(workspacePath, ['diff', '--cached']).trim();
	}
	if (stagedDiff.length > 0) {
		return stagedDiff;
	}

	const status = runGitCommand(workspacePath, ['status', '--porcelain']);
	if (status.trim().length === 0) {
		vscode.window.showInformationMessage("❌ Commit qilish uchun o'zgarish yo'q");
		return undefined;
	}

	const items: StageQuickPickItem[] = [
		{
			label: '$(check) Hammasini stage qilib generatsiya qilish',
			description: 'git add . + commit message',
			action: 'stage'
		},
		{
			label: "$(eye) Faqat ko'rib generatsiya qilish",
			description: 'Stage qilinmaydi, faqat message yaratiladi',
			action: 'preview'
		}
	];

	const picked = await vscode.window.showQuickPick(items, {
		placeHolder: "Stage qilingan o'zgarish yo'q. Nima qilamiz?"
	});

	if (!picked) {
		return undefined;
	}

	if (picked.action === 'stage') {
		try {
			execFileSync('git', ['add', '.'], {
				cwd: workspacePath,
				stdio: 'pipe'
			});
		} catch (err) {
			const message = err instanceof Error ? err.message : String(err);
			vscode.window.showErrorMessage(`git add qilishda xato: ${message}`);
			return undefined;
		}

		const newStaged = runGitCommand(workspacePath, ['diff', '--cached']);
		if (newStaged.trim().length === 0) {
			vscode.window.showErrorMessage('Stage qilingandan keyin diff topilmadi.');
			return undefined;
		}
		return newStaged;
	}

	return buildPreviewDiff(workspacePath);
}

async function safeRepoDiff(repo: GitRepository, cached: boolean): Promise<string> {
	try {
		return (await repo.diff(cached)) ?? '';
	} catch {
		return '';
	}
}

function runGitCommand(workspacePath: string, args: string[], allowFailure = false): string {
	try {
		const result = execFileSync('git', args, {
			cwd: workspacePath,
			encoding: 'utf8',
			maxBuffer: 50 * 1024 * 1024,
			stdio: ['ignore', 'pipe', 'pipe']
		});
		return result ?? '';
	} catch (err) {
		if (allowFailure) {
			const stdout = (err as { stdout?: Buffer | string }).stdout;
			if (typeof stdout === 'string') {
				return stdout;
			}
			if (stdout) {
				return stdout.toString();
			}
		}
		return '';
	}
}

function buildPreviewDiff(workspacePath: string): string | undefined {
	let preview = runGitCommand(workspacePath, ['diff']);

	const untrackedList = runGitCommand(workspacePath, ['ls-files', '--others', '--exclude-standard']);
	const untrackedFiles = untrackedList
		.split(/\r?\n/)
		.map((line) => line.trim())
		.filter((line) => line.length > 0);

	for (const file of untrackedFiles) {
		const fileDiff = runGitCommand(
			workspacePath,
			['diff', '--no-index', '--', os.devNull, file],
			true
		);
		if (fileDiff.length > 0) {
			preview += fileDiff;
		}
	}

	if (preview.trim().length === 0) {
		vscode.window.showInformationMessage("❌ O'zgarish topilmadi");
		return undefined;
	}
	return preview;
}

function ensureGitignore(workspacePath: string): void {
	const gitignorePath = path.join(workspacePath, '.gitignore');
	let content = '';

	if (fs.existsSync(gitignorePath)) {
		try {
			content = fs.readFileSync(gitignorePath, 'utf8');
		} catch {
			// fayl o'qib bo'lmasa, bo'sh deb hisoblaymiz
		}
	}

	const existing = new Set(content.split(/\r?\n/).map((line) => line.trim()));
	const missing = GITIGNORE_ENTRIES.filter((entry) => !existing.has(entry));

	if (missing.length === 0) {
		return;
	}

	let updated = content;
	if (updated.length > 0 && !updated.endsWith('\n')) {
		updated += '\n';
	}
	updated += missing.join('\n') + '\n';

	try {
		fs.writeFileSync(gitignorePath, updated, 'utf8');
	} catch (err) {
		const message = err instanceof Error ? err.message : String(err);
		vscode.window.showWarningMessage(`.gitignore yozishda xato: ${message}`);
	}
}

async function fetchSuggestions(diff: string): Promise<CommitSuggestion[] | undefined> {
	let response: Response;
	try {
		response = await fetch(API_URL, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ diff })
		});
	} catch {
		vscode.window.showErrorMessage('❌ Server bilan ulanishda xato');
		return undefined;
	}

	if (!response.ok) {
		vscode.window.showErrorMessage(`Server xatosi: ${response.status} ${response.statusText}`);
		return undefined;
	}

	let data: ApiResponse;
	try {
		data = (await response.json()) as ApiResponse;
	} catch {
		vscode.window.showErrorMessage("Server javobini o'qib bo'lmadi");
		return undefined;
	}

	if (data.error) {
		vscode.window.showErrorMessage(`Server xatosi: ${data.error}`);
		return undefined;
	}

	return data.suggestions ?? [];
}
