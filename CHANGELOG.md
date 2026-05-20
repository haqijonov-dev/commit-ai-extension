# Change Log

## [0.0.4] - 2026-05-20

### Qo'shildi
- Avtomatik `.gitignore` sozlash (node_modules, package-lock.json, dist, .env, .env.local, .DS_Store)
- Git cache'dan keraksiz fayllarni avtomatik tozalash
- `git add .` ni extension ichidan to'g'ridan-to'g'ri ishga tushirish (terminal kerak emas)
- Diff hajmini tekshirish: 50000 belgidan katta bo'lsa, foydalanuvchidan tasdiq so'ralib trim qilinadi

### O'zgartirildi
- Ish jarayoni to'liq avtomatik bo'ldi: stage/preview tanlovi olib tashlandi
- Tugma bosilganda foydalanuvchi qo'shimcha hech narsa qilmaydi — extension hammasini o'zi bajaradi
- Xato xabarlari aniqroq va batafsil yozildi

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
