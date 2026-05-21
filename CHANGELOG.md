# Change Log

## [0.0.6] - 2026-05-21

### Tuzatildi
- **Birinchi commit bug'i**: Yangi loyihada (hammasi untracked) ekstensiya "o'zgarishlar yo'q" deb noto'g'ri xato berardi. Endi `git status --porcelain` orqali untracked fayllar ham aniqlanadi
- **API refresh bug'i**: `git add .` dan keyin VS Code git API'sini kutish o'rniga `git diff --cached` to'g'ridan-to'g'ri CLI'dan o'qiladi — diff darrov tayyor bo'ladi

### Yaxshilandi
- Preview rejimi endi untracked fayllarni ham ko'rsatadi (`git diff --no-index` orqali)

## [0.0.5] - 2026-05-20

### Tuzatildi
- 0.0.4'da xato yo'qotilgan **stage/preview tanlovi** qaytarildi
- Endi staged o'zgarish yo'q bo'lsa, foydalanuvchidan tanlov so'raladi (avtomatik majburiy stage qilinmaydi)

### Saqlanadi (0.0.4 dan)
- Avtomatik `.gitignore` sozlash
- Git cache tozalash (`node_modules`, `package-lock.json`)
- Diff hajmi cheklash (50K)

## [0.0.4] - 2026-05-20

### Qo'shildi
- Avtomatik `.gitignore` sozlash (node_modules, package-lock.json, dist, .env, .env.local, .DS_Store)
- Git cache'dan keraksiz fayllarni avtomatik tozalash
- Diff hajmini tekshirish: 50000 belgidan katta bo'lsa, foydalanuvchidan tasdiq so'ralib trim qilinadi

### Tuzatildi
- node_modules yoki package-lock.json staged bo'lib qolganda "Diff juda katta" xatosi muammosi bartaraf etildi

## [0.0.3] - 2026-05-20

### O'zgartirildi
- Status bar va Source Control panel ikonkasi endi bir xil custom AI ikona (PNG dan WOFF fontga aylantirildi)
- `contributes.icons` orqali maxsus codicon ro'yxatga olindi

## [0.0.2] - 2026-05-20

### O'zgartirildi
- Source Control panelidagi tugma ikonkasi maxsus dizaynli AI ikonaga yangilandi
- README va metadata yangilandi

## [0.0.1] - 2026-05-19

### Qo'shildi
- AI yordamida git commit message yaratish funksiyasi
- Source Control panelida `🚀 commit-ai` tugmasi
- Status bar'da `🚀 commit-ai` tugmasi
- Hotkey qo'llab-quvvatlash: `Ctrl+Shift+G Ctrl+Shift+M`
- Conventional Commits formati (`feat`, `fix`, `docs`, `refactor`, `chore`, `style`, `test`, `perf`)
- Emoji bilan formatlangan QuickPick interfeysi
- Avtomatik stage qilish (`git add .` ekvivalenti) — terminal kerak emas
- Stage qilmasdan preview rejimi
- Staged va unstaged o'zgarishlarni avtomatik aniqlash
- Yangi (untracked) fayllarni ham hisobga olish
- Xatolarni foydalanuvchiga ko'rinarli tarzda ko'rsatish
