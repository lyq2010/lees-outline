<div align="center">

<img src=".dev/public/outline/images/favicon.svg" alt="Outline" width="88" height="88">

<h1>Outline</h1>

**Тема LuCI для OpenWrt в стиле ChatGPT.**

<a href="https://github.com/lyq2010/lees-outline/releases/latest"><picture><source media="(prefers-color-scheme: dark)" srcset="https://shieldcn.dev/github/release/lyq2010/lees-outline.svg?variant=secondary&font=geist&mode=dark"><img alt="Последний релиз" src="https://shieldcn.dev/github/release/lyq2010/lees-outline.svg?variant=secondary&font=geist&mode=light"></picture></a>
<a href="https://github.com/lyq2010/lees-outline/actions/workflows/ci.yml"><picture><source media="(prefers-color-scheme: dark)" srcset="https://shieldcn.dev/github/ci/lyq2010/lees-outline.svg?variant=secondary&font=geist&mode=dark"><img alt="CI" src="https://shieldcn.dev/github/ci/lyq2010/lees-outline.svg?variant=secondary&font=geist&mode=light"></picture></a>
<a href="https://github.com/lyq2010/lees-outline/releases"><picture><source media="(prefers-color-scheme: dark)" srcset="https://shieldcn.dev/github/downloads/lyq2010/lees-outline.svg?variant=secondary&font=geist&mode=dark"><img alt="Загрузки" src="https://shieldcn.dev/github/downloads/lyq2010/lees-outline.svg?variant=secondary&font=geist&mode=light"></picture></a>
<a href="LICENSE"><picture><source media="(prefers-color-scheme: dark)" srcset="https://shieldcn.dev/badge/license-Apache%202.0.svg?variant=secondary&font=geist&logo=lu:Scale&mode=dark"><img alt="Лицензия: Apache 2.0" src="https://shieldcn.dev/badge/license-Apache%202.0.svg?variant=secondary&font=geist&logo=lu:Scale&mode=light"></picture></a>
<br>
<a href="https://openwrt.org/"><picture><source media="(prefers-color-scheme: dark)" srcset="https://shieldcn.dev/badge/OpenWrt-%E2%89%A5%2023.05%20%C2%B7%20ipk%20%C2%B7%20apk.svg?variant=secondary&font=geist&logo=openwrt&mode=dark"><img alt="OpenWrt 23.05 и новее" src="https://shieldcn.dev/badge/OpenWrt-%E2%89%A5%2023.05%20%C2%B7%20ipk%20%C2%B7%20apk.svg?variant=secondary&font=geist&logo=openwrt&mode=light"></picture></a>
<a href="https://tailwindcss.com/"><picture><source media="(prefers-color-scheme: dark)" srcset="https://shieldcn.dev/badge/Tailwind%20CSS-4.svg?variant=secondary&font=geist&logo=tailwindcss&mode=dark"><img alt="Tailwind CSS 4" src="https://shieldcn.dev/badge/Tailwind%20CSS-4.svg?variant=secondary&font=geist&logo=tailwindcss&mode=light"></picture></a>
<a href="https://vite.dev/"><picture><source media="(prefers-color-scheme: dark)" srcset="https://shieldcn.dev/badge/built%20with-Vite.svg?variant=secondary&font=geist&logo=vite&mode=dark"><img alt="Vite" src="https://shieldcn.dev/badge/built%20with-Vite.svg?variant=secondary&font=geist&logo=vite&mode=light"></picture></a>

[**Быстрый старт**](#-быстрый-старт) &nbsp;·&nbsp; [Возможности](#-возможности) &nbsp;·&nbsp; [Скриншоты](#-скриншоты) &nbsp;·&nbsp; [Настройки](#-настройки) &nbsp;·&nbsp; [Совместимость](#-совместимость) &nbsp;·&nbsp; [Вопросы](#-вопросы-и-ответы)

[English](README.md) &nbsp;·&nbsp; **Русский** &nbsp;·&nbsp; [简体中文](README_zh.md)

</div>

<br>

Outline делает LuCI вашего роутера похожим на **настройки ChatGPT** и по виду, и
по ощущениям: кнопки-пилюли, карточки с тонкими разделителями, спокойная
типографика, **светлая и тёмная тема**, а страницы переключаются **без
перезагрузки**. Это обычная тема: установите её, и все страницы, включая
установленные вами приложения, подстроятся под неё.

<p align="center">
  <img src=".github/preview/hero.webp" alt="Вход Outline в светлой и тёмной теме" width="100%">
</p>

> 2.0.0 独立维护版，基于 [tickcount/luci-theme-outline v1.5.0](https://github.com/tickcount/luci-theme-outline/tree/v1.5.0)。保留上游许可证与版权；包含 OpenClash 兼容修复和主题简体中文资源，不含主题自主更新器。

## 🚀 Быстрый старт

1. **Установите** на роутер (по SSH):

   ```sh
   wget -qO- https://raw.githubusercontent.com/lyq2010/lees-outline/master/install.sh | sh
   ```

2. **Обновите страницу LuCI.** Скрипт сам делает Outline активной темой.
3. **Настройте под себя** в <kbd>Система</kbd> › <kbd>Система</kbd> ›
   <kbd>Язык и тема</kbd>, прямо под полем «Оформление»: режим, пресет, цвета,
   шрифты, логотип и иконку приложения.

> [!TIP]
> Нажмите <kbd>⌘</kbd> <kbd>K</kbd> (или <kbd>Ctrl</kbd> <kbd>K</kbd>) на любой
> странице, чтобы перейти к любой странице или вкладке.

## ✨ Возможности

<table>
  <tr>
    <td width="50%" valign="top">
      <h3>🧭 Верхнее меню или боковая панель</h3>
      <p>Боковая панель со сворачиваемыми разделами (прикреплённая, плавающая или со страницей-карточкой), плавающие пилюли или полоса вверху, по желанию поверх размытой фоновой картинки. На телефонах меню боковой панели в матовой выдвижной панели, а верхняя полоса в выбранном стиле.</p>
    </td>
    <td width="50%" valign="top">
      <h3>⚡ Без полной перезагрузки</h3>
      <p>При переходе между страницами LuCI меняется только содержимое, поэтому всё происходит мгновенно. От адреса роутера через вход в LuCI переходит одна и та же колонка, без пустой страницы между ними. Браузеры без Navigation API загружают страницы как обычно.</p>
    </td>
  </tr>
  <tr>
    <td valign="top">
      <h3>🌗 Светлая, тёмная и пресеты</h3>
      <p>Как в системе, светлая или тёмная; выбирается в настройках или командной палитре, запоминается и не мигает при загрузке. Пресеты из ChatGPT и коллекции Codex (Catppuccin, Dracula, Nord, Tokyo Night, …) или свои цвета.</p>
    </td>
    <td valign="top">
      <h3>⌘ Командная палитра</h3>
      <p>Поиск в стиле ChatGPT: наберите несколько букв, чтобы перейти к любой странице или вкладке из меню.</p>
    </td>
  </tr>
  <tr>
    <td valign="top">
      <h3>🎨 Внешний вид ChatGPT</h3>
      <p>Кнопки-пилюли, карточки с тонкими разделителями, приглушённые описания, графики и легенды в стиле Analytics на графиках реального времени.</p>
    </td>
    <td valign="top">
      <h3>🧩 Приложения тоже вписываются</h3>
      <p>Исправления для страниц сторонних приложений, например Podkop и его форков; приложения, рассчитанные на цвета Bootstrap, получают цвета Outline; у неизвестных разделов иконка с буквой.</p>
    </td>
  </tr>
  <tr>
    <td valign="top">
      <h3>🏷️ Ваш брендинг</h3>
      <p>Логотип Outline, OpenWrt или свой, и одна иконка приложения, из которой делаются все favicon и иконки для домашнего экрана. Картинки, которые больше не используются, удаляются, чтобы не занимать память роутера.</p>
    </td>
    <td valign="top">
      <h3>📦 本地安装包</h3>
      <p>仅手动安装经过核验的本地安装包；没有在线更新器、自动更新或更新入口。</p>
    </td>
  </tr>
</table>

## 📸 Скриншоты

<table>
  <tr>
    <td width="50%" valign="top"><img src=".github/preview/interfaces.webp" alt="Интерфейсы"><p align="center"><sub><b>Интерфейсы</b></sub></p></td>
    <td width="50%" valign="top"><img src=".github/preview/interface-advanced.webp" alt="Настройки интерфейса, Advanced Settings"><p align="center"><sub><b>Настройки интерфейса</b> в диалоге: Advanced Settings</sub></p></td>
  </tr>
  <tr>
    <td valign="top"><img src=".github/preview/firewall-zones.webp" alt="Зоны межсетевого экрана"><p align="center"><sub><b>Межсетевой экран</b>: зоны и общие настройки</sub></p></td>
    <td valign="top"><img src=".github/preview/rules.webp" alt="Правила межсетевого экрана"><p align="center"><sub><b>Правила межсетевого экрана</b></sub></p></td>
  </tr>
</table>

<p align="center">
  <img src=".github/preview/outline-settings.webp" alt="Настройки Outline" width="100%">
  <br>
  <sub><b>Настройки Outline</b> в System › Language and Style</sub>
</p>

<p align="center">
  <img src=".github/preview/layouts.webp" alt="Варианты боковой и верхней панели" width="100%">
  <br>
  <sub><b>Навигация</b>: боковая панель (прикреплённая, плавающая или встроенная) или верхняя панель из пилюль либо полосой.</sub>
</p>

<p align="center">
  <img src=".github/preview/backdrop.webp" alt="Фоновая картинка за правилами межсетевого экрана, светлая и тёмная тема" width="100%">
  <br>
  <sub><b>Фоновая картинка</b> за всем окном, включая вход: размыта под цветом страницы, на светлой и тёмной теме.</sub>
</p>

<p align="center">
  <img src=".github/preview/mobile.webp" alt="Outline на телефонах" width="100%">
  <br>
  <sub><b>На телефонах</b>: меню в матовой выдвижной панели, верхняя полоса в стиле выбранного навбара.</sub>
</p>

## 🔧 Настройки

<kbd>Система</kbd> › <kbd>Система</kbd> › <kbd>Язык и тема</kbd>, под полем
«Оформление», пока в нём выбрана Outline, по образцу
<i>Настройки › Внешний вид</i> в ChatGPT и Codex:

| Раздел                       | Что в нём                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| ---------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Outline**                  | 本地版本信息；彻底移除 Outline                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| **Appearance (внешний вид)** | Режим (как в системе, светлый, тёмный); навигация (боковая панель: прикреплённая, плавающая или со страницей-карточкой; или верхнее меню: пилюли или полоса); фоновая картинка, размытая за всем окном; логотип (Outline, OpenWrt или загруженный) и одна иконка приложения для всех favicon и иконок домашнего экрана; пресет (Outline, ChatGPT и коллекция Codex: Absolutely, Ayu, Catppuccin, Dracula, Everforest, GitHub, Gruvbox, Linear, Nord, Rose Pine, Solarized, Tokyo Night, Vercel, …); акцентный цвет, цвета фона и текста; шрифты и размеры интерфейса, содержимого и кода; контраст; меньше анимации; отдельные светлая и тёмная темы |

Изменения видны только на странице настроек и сохраняются обычными кнопками LuCI
<kbd>Сохранить</kbd> или <kbd>Сохранить и применить</kbd>. Темы копируются и
импортируются строками `outline-theme-v1:`, строки Codex `codex-theme-v1:` тоже
импортируются. Как это устроено: [.dev/docs/settings.md](.dev/docs/settings.md).

## 🧪 Совместимость

|                   | Поддержка                                                                                                   |
| ----------------- | ----------------------------------------------------------------------------------------------------------- |
| **OpenWrt**       | 23.05.0 и новее (шаблоны ucode и JavaScript API LuCI); `.ipk` до 24.10 включительно, `.apk` начиная с 25.12 |
| **Chrome / Edge** | 111+ (март 2023)                                                                                            |
| **Safari**        | 16.4+ (март 2023)                                                                                           |
| **Firefox**       | 128+ (июль 2024)                                                                                            |

> [!NOTE]
> Переход между страницами без перезагрузки использует
> [Navigation API](https://developer.mozilla.org/en-US/docs/Web/API/Navigation_API)
> там, где он есть (Chrome и Edge 105+, Safari 26.2+, Firefox 147+). Остальные
> браузеры загружают страницы как обычно, и ничего не теряется.

## 📥 本地安装

主题内没有更新器。一键安装器仅在手动执行时下载并校验发行包；也可从 Release 下载包和校验文件，核对 SHA256 后安装：

```sh
apk add --allow-untrusted /tmp/luci-theme-outline-2.0.0-r1.apk
```

卸载可使用 `apk del luci-theme-outline`，或使用主题设置中的移除功能。
完整安装、备份及回滚方法见 [.dev/docs/release-2.0.0.md](.dev/docs/release-2.0.0.md)。

<details>
<summary><b>Сборка из исходников</b></summary>

<br>

`htdocs/` нет в git: CSS и JS темы сначала собираются из `.dev/` с помощью
[pnpm](https://pnpm.io) (Node 22+), а потом OpenWrt SDK упаковывает их.

**В Docker**, как при выпуске релиза:

```sh
git clone https://github.com/lyq2010/lees-outline.git luci-theme-outline
cd luci-theme-outline
.dev/scripts/build-packages.sh        # или: ipk | apk
```

Скрипт собирает `htdocs/`, затем в Docker `.ipk` (SDK OpenWrt 24.10) и `.apk`
(SDK 25.12) и складывает их вместе с `sha256sums.txt` в `dist/`.

**В своём дереве исходников или SDK** с установленными feeds (24.10 и старше
собирают `.ipk`, 25.12 и новее `.apk`):

```sh
git clone https://github.com/lyq2010/lees-outline.git package/luci-theme-outline
(cd package/luci-theme-outline/.dev && pnpm install --frozen-lockfile && pnpm build)
./scripts/feeds update -a && ./scripts/feeds install -a
make menuconfig    # LuCI → Themes → luci-theme-outline
make package/luci-theme-outline/compile V=s
```

Пакет появится в `bin/packages/<arch>/base/`; скопируйте его на роутер и
установите через opkg или apk.

</details>

## ❓ Вопросы и ответы

<details>
<summary><b>Как вернуть стандартную тему?</b></summary>

<br>

Выберите другое оформление в <kbd>Система</kbd> › <kbd>Система</kbd> ›
<kbd>Язык и тема</kbd> или запустите установщик с `--uninstall`.
Настройки Outline сохраняются, и если вернуться к ней позже, они восстановятся.

</details>

<details>
<summary><b>Не сломаются ли страницы моих приложений?</b></summary>

<br>

Outline оформляет стандартные элементы LuCI, на которых построено большинство
приложений, и содержит исправления для страниц, которые свёрстаны по-своему
(среди них Podkop и его форки). Приложения, написанные под цветовые переменные
Bootstrap, получают цвета Outline.

</details>

<details>
<summary><b>У меня старый браузер. Всё будет работать?</b></summary>

<br>

Нужен один из браузеров из раздела [Совместимость](#-совместимость). Мгновенное
переключение страниц работает там, где браузер это поддерживает; в остальных
страницы просто загружаются как обычно.

</details>

## 🙏 Благодарности

Спасибо:

- [luci-theme-shadcn](https://github.com/eamonxg/luci-theme-shadcn), теме, форком которой является Outline
- [shadcn/ui](https://github.com/shadcn-ui/ui), исходному дизайн-языку
- [Lucide](https://github.com/lucide-icons/lucide), за иконки
- [Twemoji](https://github.com/twitter/twemoji), за флаги стран в системах, где их нет (CC-BY 4.0, через [country-flag-emoji-polyfill](https://github.com/talkjs/country-flag-emoji-polyfill))
- [Linear](https://linear.app), за вдохновение для цветовой системы
- [Vite](https://vite.dev/) и [Tailwind CSS](https://tailwindcss.com/)
- [luci-theme-bootstrap](https://github.com/openwrt/luci/tree/master/themes/luci-theme-bootstrap), за структуру шаблонов и приёмы интеграции с LuCI
- [luci-theme-material](https://github.com/openwrt/luci/tree/master/themes/luci-theme-material), за подход к отрисовке бокового меню
- [luci-theme-footstrap](https://github.com/VizzleTF/luci-theme-footstrap), теме LuCI со своим клиентским роутером; переключение страниц в Outline заимствует часть её идей и строит их на Navigation API (см. [документацию роутера](.dev/docs/router.md))
- [Claude Code](https://claude.ai/code)

---

<div align="center">
<sub>Сделано для OpenWrt · <a href="LICENSE">Apache 2.0</a> · <a href="#readme">Наверх ↑</a></sub>
</div>
