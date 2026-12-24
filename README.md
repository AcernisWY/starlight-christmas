# 星光圣诞夜 · Starlight Christmas

在旋转的星光圣诞树上挂照片和视频，写一张带倒计时的贺卡。制作、预览、保存都在浏览器里完成。

[打开在线编辑器](https://acerniswy.github.io/starlight-christmas/) · [下载离线编辑器](https://github.com/AcernisWY/starlight-christmas/releases/latest/download/starlight-studio.html) · [查看手机效果](docs/phone.jpg)

![星光圣诞夜编辑器](docs/studio.jpg)

## 做好以后，怎么发给别人？

1. 打开编辑器，点击 **选择照片或视频**。初次添加会替换全部示例图。若要保留其他示例，点选一张后使用 **替换**。
2. 打开 **贺卡与文案**，填写首页短句、祝福和落款。倒计时可选，目标时间使用北京时间（UTC+8），支持修改开始和到时文案。
3. 点击 **导出分享 → 下载成品网页**。在自己的浏览器里先打开看看，再把下载的 **一个 HTML 文件** 作为附件发给对方。文件里已经包含照片、视频、字体、动画和文字。
4. 对方把文件保存到设备，用支持 JavaScript 的浏览器打开，就能旋转树、点开照片、播放视频、点亮烟花和读贺卡。收件人不需要编辑器、Git 或账号。

部分聊天软件会限制 HTML 附件。可以改发「导出分享 → 发布网站或交给别人继续编辑 → 下载网站包 ZIP」生成的压缩包，请对方先解压，再用浏览器打开 `index.html`。iOS 文件快速预览、某些聊天内置浏览器和邮件预览可能无法运行脚本，手机用户也可以将作品部署到可信的静态托管服务后分享网址。

**请发送导出的文件。** 在线编辑器地址只会打开工具和该浏览器自己的本地草稿。作品没有自动上传，也没有默认生成公开链接。

## 在 iPhone 上打开

- 在 Safari 中打开[在线编辑器](https://acerniswy.github.io/starlight-christmas/)。手机默认使用竖屏预览。照片列表出现后即可编辑，圣诞树加载完成后可以预览和导出。
- 如果网络中断，预览区会出现「重新加载」。若已经编辑，请先点「保存草稿」。长时间连页面都看不到时，可以切换网络后重试。
- 如果本机草稿读取超时，编辑器会保留原有草稿并提示手动保存。这次编辑请使用「保存草稿」下载文件。
- 给 iPhone 用户分享成品时，建议把网站包解压后部署到可访问的静态网站，发送成品网址。请先确认照片和文字适合公开。

## 保存和继续编辑

| 你要做什么 | 在编辑器里的操作 |
| --- | --- |
| 修改照片顺序 | 拖动缩略图，或选中后点前移、后移 |
| 修正方向 | 选中照片，点旋转，每次顺时针 90° |
| 只展示贺卡 | 清空照片，点击圣诞树即可读卡 |
| 备份和换设备 | 点击「保存草稿」下载 `.starlight.json` |
| 接着修改自己或别人发来的作品 | 点击「打开作品」选择本工具生成的 JSON 或 HTML |
| 下载适合放到网站上的源码 | 下载网站包，里面有独立的 `index.html`、说明和许可 |
| 清除当前电脑的草稿 | 保留需要的文件后，选择「恢复示例」 |

浏览器支持 IndexedDB 时，会在本机暂存一份最近的草稿。不同浏览器或网站地址不共享草稿，清除网站数据或使用隐私模式可能使它丢失。需要长期保存时，请下载草稿。

![预览与贺卡](docs/card.jpg)

## 文件与隐私

- 可使用 0 到 16 张照片或视频，单项不超过 30 MiB，处理后的媒体总量约 48 MiB 以内。浏览器编码和内嵌资源会使最终文件增大。移动设备建议少用大视频。
- 支持常见 JPG、PNG、WebP、AVIF、GIF 静态画面及浏览器可解码的 MP4、WebM。支持 HEIC/HEIF 解码的浏览器也能导入这两种格式，否则请先转换为 JPEG。照片自动转正并等比压缩，长边至多 2200 像素。视频保留原文件、原声及其元数据。跨设备推荐 MP4（H.264 + AAC）。
- 所有编辑与渲染在本机进行。静态托管服务会处理打开编辑器时的普通网页请求。应用没有素材上传、统计代码或第三方 CDN。
- 成品和草稿都包含可提取的内容，任何拿到文件的人都能查看和再编辑。请勿将私人作品提交到公开仓库。请仅运行来源可信的 HTML 文件。
- 如需公开分享链接，可把导出的网站包解压到自己的独立静态站点。在 GitHub Pages 上可以使用单独的仓库，将解压后的 `index.html` 放在根目录，选择 Settings → Pages → Deploy from a branch → main → /(root)。请确认你有权公开全部素材。
- 仓库只含通用编辑器及八张原创冬日示例插画。模板使用 MIT 许可，字体使用各自附带的 SIL OFL。个人照片、视频和祝福的权利归相应权利人。

## 开发与部署

根目录的 `index.html` 可以直接打开或静态托管。修改源文件后，在根目录运行 `python build.py`，只需要 Python 3.9 或更新版本的标准库。构建会生成两份单文件编辑器，均支持离线使用。

- `index.html` 是随仓库提交的轻量网页版，内置较小的背景和示例图。预览加载前即可编辑。
- `starlight-studio.html` 是随 GitHub Release 发布的高清版，保留背景和示例图的原始分辨率。两个版本对用户导入的照片和视频采取相同的处理方式。

若更换内置背景或示例插画，先安装 Pillow 并运行 `python compact.py` 生成网页用的小图，再构建并提交 `assets/compact/` 和 `index.html`。

| 目录或文件 | 用途 |
| --- | --- |
| `editor/shell.html`、`editor/style.css`、`editor/icons.svg` | 编辑界面与响应式布局 |
| `editor/studio.js` | 素材管理、表单、实时预览、导出及系统分享 |
| `editor/project.js` | 版本化项目数据、草稿恢复、HTML 导入与导出 |
| `editor/media.js`、`editor/zip.js` | 文件处理、封面与网站打包 |
| `viewer/template.html`、`viewer/boot.js`、`viewer/style.css` | 收件人页面与贺卡 |
| `viewer/scene.js`、`viewer/effects.js`、`viewer/orbit.js` | 立体粒子、飘雪烟花与照片布局 |
| `viewer/app.js`、`viewer/album.js` | 旋转、触控、相册、播放和倒计时 |
| `assets/`、`demo/` | 本地字体、授权、背景、装饰与原创示例 |

可选的开发测试使用 Node.js 和 Playwright。在项目根目录依次运行以下命令。

```sh
npm install --no-save --package-lock=false playwright
npx playwright install chromium webkit
node tests/roundtrip.cjs
node tests/mobile.cjs
```

可以通过环境变量 `CHROME_PATH` 指定本机 Chrome 或 Edge 可执行文件，跳过 Chromium 安装。测试在临时目录和离线浏览器环境中验证上传、旋转、替换、排序、自动保存、倒计时、成品打开、导入回读和纯贺卡模式。

手机测试使用本机 HTTP 服务与 Playwright WebKit，覆盖分段加载、加载中编辑、触控、导出、存储超时和图形加速失败。设备尺寸采用 iPhone 视口，实际 iOS 上的系统分享与文件预览需在对应设备上验证。
