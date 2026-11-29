# 漫览画廊技术文档

本文面向本地运行、维护馆藏和部署画廊的开发者。画廊介绍与参观方式见 [README](../README.md)。

当前版本：**1.4.0 · 2026-10-24**。扩充达芬奇馆藏、调整五厅布局与作品展示比例，并加入悬停显名、点击跨厅导航的淡色地面箭头；统一使用默认高清瓦片，移除额外原画切换与超高分辨率金字塔。

## 技术栈与目录

| 部分 | 实现 |
| --- | --- |
| 3D 展厅、模型与漫游 | Three.js |
| 绘画高清细看 | OpenSeadragon + OSS DZI 瓦片 |
| 应用与构建 | TypeScript、Vite、npm |
| 图像处理 | sharp |
| 线上托管 | GitHub Pages（应用）+ 阿里云 OSS（资源）+ GitHub Actions |

运行所需的画作图像、瓦片、雕塑模型和 Draco 解码器统一从 OSS 版本目录加载，不再存入 Git 或随 Pages 发布。`public/assets/` 仅用于本地资源处理与备份，已被 Git 忽略；外部馆藏与许可页面作为来源链接。依赖版本以 [package.json](../package.json) 和锁文件为准。

## 当前展厅与启动流程

五厅连续相通：斯奈德斯—伦勃朗—达芬奇；从西侧进入达芬奇厅后，向右（南侧）转入米开朗基罗—图特摩斯雕塑翼，整体为L形动线。五厅按作者命名为伦勃朗厅、斯奈德斯厅、达芬奇厅、米开朗基罗厅与图特摩斯厅；后者保留“奈费尔提蒂王后像”副标题，工作室归属依据[柏林国立博物馆的发掘说明](https://www.smb.museum/en/museums-institutions/aegyptisches-museum-und-papyrussammlung/collection-research/bust-of-nefertiti/discovery-and-partage/)。空间数据由 `src/museum-layout.mjs` 统一维护，建筑、门洞、行走区域和路线规划共用同一套坐标。

- 伦勃朗厅21×19米、斯奈德斯厅24.5×22米，层高8米。达芬奇厅扩大为20×28米、层高8米，两座雕塑厅各10×10米、层高5.8米，总面积约1698平方米。达芬奇厅共14件作品：《最后的晚餐》位于北墙，8件小幅作品在西墙入口两侧，东墙并置两版《岩间圣母》《圣母子与圣安娜》《三博士来朝》，南墙《天使报喜》避开雕塑区入口。新增9件作品的原图、许可与尺寸来源记录在 `docs/leonardo-expansion-sources.json`。
- 27件绘画及纸上作品中，《最后的晚餐》以原作8.8×4.6米展示，其余26件作品以原作尺寸的2倍宽高展示，1个场景单位等于1米。`physicalSize` 保存高、宽（厘米）、尺寸来源和核对日期；`src/artwork-scale.mjs` 在加载时转换为米并乘以作品的 `displayScale`（《最后的晚餐》为1，其余为2，字段省略时为1）。原作尺寸记录保持不变，挂画高度按放大后的画框重新计算，两件雕塑保持原有尺寸与底座，在小厅西侧中段布置，避开南北通道。
- 第二厅只展出冬宫的《鱼摊》《水果摊》《猎物摊》《蔬菜摊》，画面约宽6.82—6.84米、高4.12—4.16米。
- 第二厅北墙陈列《水果摊》《鱼摊》，南墙陈列《蔬菜摊》《猎物摊》，沿各墙局部横轴分别位于-5.5米、5.5米，画心统一为3.42米。同墙画面之间约4.17米，计入画框与展签仍有约2.75米空隙；东西侧墙和东侧门洞留空。进入或回到观赏点时看向《水果摊》。暂移出的四幅作品完整元数据保存在 `docs/market-hall-reserve.json`，图像和故事保留，可恢复；活动目录 `docs/market-hall-catalog.json` 仅含四幅冬宫作品，重新导入不会加回暂移作品。
- 装饰画框为数字设计，边宽随作品短边缩放并限制在4—20厘米。挂画高度按墙面组合与作品大小安排：伦勃朗厅北墙画心为3.96米、南墙3.19米、西墙3.27米。达芬奇厅的小幅作品统一采用2.1米画心，西墙《丽塔圣母》也保持这一观看高度，不强行跟随大幅《圣母子与圣安娜》的3.02米画心，避免小画悬浮过高。展签和射灯随挂画位置调整。漫游与驻足保持1.65米眼高，驻足视线看向画心；画框底部仍高于1.02米护墙线。
- 斯奈德斯—伦勃朗门洞宽4.4米、高4.8米；伦勃朗—达芬奇门洞宽3.2米、高3.8米；雕塑翼两道南北门洞宽3米、高3.8米。墙厚0.2米，门洞、门框、标牌与踢脚线均支持四个方向，转角门口没有封墙或横跨开口的线脚。
- 进入或「回到观赏点」时，伦勃朗与市场厅位于中央，达芬奇厅位于中心以南7米并先看向北墙《最后的晚餐》，雕塑厅位于东南侧并朝向雕塑，以便同时看见作品与底座。长凳偏置到侧后方，达芬奇厅长凳位于西南侧。雕塑中心位于房间中心向西2.6米、纵向居中；从北门往南进入时，两件作品均在右手边。展厅内的模型及展台整体绕Y轴旋转90度，面朝东侧中央通道，进门可见面部侧面，展签也朝向通道；独立3D细看保留原有方向。中央南北通道可直走，展台周围保留绕行空间。
- `src/doorway-guide.ts` 在每道门的两侧房间分别生成地面导视：每一侧只有一个居中的宽幅半透明箭头，目标厅名写在箭身内部，没有额外底板或当前厅信息。首字靠近观看者，沿箭尾到箭尖的方向逐字竖排，单字正向朝向接近门口的观众；默认使用 0.06 的材质不透明度，叠加画布透明度后箭身仅约 2.4%、轮廓约 4.2%，且不显示厅名；鼠标悬停或准星瞄准时切换为带厅名的纹理并提亮至 0.42，移开立即恢复。普通鼠标模式逐帧按实际指针位置拾取。导视贴地、不参与碰撞，但作为独立拾取目标；点击后复用 `planWalk` 沿门洞导航到目标展厅中央，支持手动移动或 Esc 中断。拾取遵守墙面遮挡，并只允许选择当前房间一侧的箭头。门楣同步使用作者厅名并增大字号。
- 两座雕塑底座顶部均为1.52米，模型按包围盒缩放至2.05米高，底部落在展台上。数字展示比例不等同于原作尺寸。底座参与行走边界，自动路线绕开展台。
- 初次加载直接显示伦勃朗展厅。展厅切换面板默认隐藏，不生成初始空间预览；打开时选择当前房间，按需生成实际场景截图并缓存。
- 桌面鼠标锁定由用户点击触发。锁定失败时回退到拖动看向，触屏使用摇杆和拖动。
- 画作本体采用两步点击：先驻足，再打开高清；绘画展签与雕塑展签直接打开介绍，雕塑本体直接打开3D细看。
- 介绍层只暂停背景，不能给包含介绍的 `#app` 整体设置 `inert`。关闭时恢复此前的查看器或展厅；点击关闭与Esc的鼠标恢复行为分别处理。

## 雕塑资源与查看器

| 模型 | 体积 | 来源与许可 |
| --- | --- | --- |
| 米开朗基罗《蹲伏的男孩》 | 6,023,996字节 | [Scan-the-World / Zenodo](https://zenodo.org/records/21353106)，[CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/) |
| 《奈费尔提蒂王后半身像》 | 12,178,252字节 | [柏林国立博物馆 / TrigonArt 2008年扫描](https://www.smb.museum/en/museums-institutions/aegyptisches-museum-und-papyrussammlung/collection-research/bust-of-nefertiti/the-replica/)，[CC BY-NC-SA 3.0 DE](https://creativecommons.org/licenses/by-nc-sa/3.0/de/) |

奈费尔提蒂使用已压缩的GLB，保留200万个三角面、4096×4096彩色贴图、Draco压缩和原彩绘材质。《蹲伏的男孩》源模型无材质，应用统一暖白石材。来源、署名、校验值与转换说明分别保存在 [男孩模型元数据](https://halfbvg-art-assets.oss-cn-shanghai.aliyuncs.com/art-gallery/releases/835e10133392/assets/sculptures/crouching-boy/metadata.json) 和 [王后模型元数据](https://halfbvg-art-assets.oss-cn-shanghai.aliyuncs.com/art-gallery/releases/835e10133392/assets/sculptures/nefertiti/metadata.json)。

- [sculptures.json](../src/data/sculptures.json)：两件雕塑的展厅、模型、封面、介绍、署名与许可。
- [sculpture-model.ts](../src/sculpture-model.ts)：按作品ID独立缓存和重试，展厅与细看共享解码后的几何与材质。Draco解码器与模型从同一个 OSS 版本目录加载。
- [sculpture-pedestal.ts](../src/sculpture-pedestal.ts)：内收石质台身、分层台脚、铜边、接地阴影和可点击展签；石材纹理本地生成。
- [sculpture-viewer.ts](../src/sculpture-viewer.ts)：独立3D细看、旋转、缩放、平移、重置、自动旋转与参考网格。关闭时销毁控件、渲染器和WebGL上下文；异步会话标记阻止过期结果覆盖新一轮查看。
- [hall-browser.ts](../src/hall-browser.ts)：按需打开的展厅切换面板。预览同时加载门洞视野内可见的相邻雕塑，避免出现空展台。

## 安装与启动

需要 Node.js 22.12+ 和 npm；GitHub Actions 使用 Node.js 24。

```bash
cd art-gallery
npm ci
npm run dev
```

开发服务器默认监听 **0.0.0.0:5173**。无需下载资源目录：开发模式通过 Vite 的 `/__gallery_assets/` 代理从 OSS 获取资源，因此 localhost 和局域网访问不依赖 OSS 的跨域白名单。

- 本机：http://localhost:5173/
- 局域网：使用电脑当前的局域网 IP，例如 `http://<电脑IP>:5173/`。

手机与电脑连接同一局域网，访问电脑的 Wi-Fi IP；IP 变化后需换成新地址。公共 Wi-Fi 可能启用设备隔离，因此手机访问失败不一定是应用故障；也可检查本机防火墙是否允许此端口。

## GitHub 与在线访问

- 仓库：https://github.com/AnonBug/art-gallery
- 在线画廊：https://anonbug.github.io/art-gallery/
- 部署记录：https://github.com/AnonBug/art-gallery/actions/workflows/deploy.yml

`main` 分支每次推送会自动安装依赖、运行测试和 OSS 资源检查，再通过 GitHub Actions 构建并部署至 GitHub Pages。Pages 发布源为 GitHub Actions，工作流位于 `.github/workflows/deploy.yml`。发布包仅包含 HTML、CSS、JavaScript 和图标；Vite 设置 `publicDir: false`，即使本地留有完整资源也不会复制进 `dist/`。

当前默认资源根地址在 `src/asset-path.mjs`：

```text
https://halfbvg-art-assets.oss-cn-shanghai.aliyuncs.com/art-gallery/releases/835e10133392/
```

资源目录需保持为 `<release>/assets/artworks/...`、`<release>/assets/sculptures/...`、`<release>/assets/draco/...`。作品配置仍使用 `/assets/...`，统一在应用边界转换；网站首页链接和 Vite 构建文件继续使用 Pages 的子目录前缀。DZI 的相对瓦片地址自然落在同一 OSS release 下。

更换 release 时可修改默认地址，或复制 `.env.example` 为 `.env.local` 设置 `VITE_ASSET_BASE_URL`；也可在构建命令/CI 环境中提供该变量。变量是公开 URL，不需要 OSS 密钥；修改后需重启开发服务器或重新构建。`assets:check` 默认读取 production 环境，与正式构建一致；自定义模式使用 `--mode <mode>`。

OSS 资源需允许匿名 GET/HEAD，CORS 允许网站 origin `https://anonbug.github.io`（不含 `/art-gallery/` 路径）。OpenSeadragon 使用匿名跨域请求，不携带凭据。当前 bucket 未允许 localhost 跨域：`npm run dev` 的代理已处理本地开发；生产构建使用直接 OSS 地址，在本地执行 `npm run preview` 时需将预览 origin（例如 `http://localhost:4173`）加入 OSS CORS 和防盗链 Referer 白名单。开发代理不转发浏览器的 Origin、Referer、Cookie 或 Authorization；bucket 需允许空 Referer。

`originals/`、`public/assets/`、依赖目录、构建产物与本地环境变量不上传仓库。本次迁移停止跟踪现有资源，保留本地副本，不改写旧 Git 历史。资源处理和完整像素校验仍可使用本地副本，日常开发及 CI 无需它们。

```bash
npm run dev                # 从 OSS 代理加载资源，支持 localhost / 局域网
npm run build -- --base=/art-gallery/  # TypeScript + Pages 子目录构建
npm run preview -- --base=/art-gallery/  # 需 OSS 允许预览 origin
npm test                   # 交互、资源路径与图片处理回归测试
npm run assets:check       # OSS 可达性、CORS、DZI 尺寸、全量瓦片及模型体积
npm run assets:check -- --base https://example.com/releases/new/ --origin https://anonbug.github.io
npm run assets:check:local # 仅资源维护时：完整本地资源的像素、哈希及瓦片校验
```

远程检查结果写入已忽略的 `output/oss-resource-audit.json`；本地深度检查仍写入 `docs/resource-audit.json`。远程检查不会下载完整模型或每张瓦片解码，资源生成后应先做本地深度检查。

如本机安装了全局 libvips，sharp 安装可能尝试本地编译。可用下面的命令强制使用 npm 预编译依赖，之后仍照常 npm ci：

```bash
SHARP_IGNORE_GLOBAL_LIBVIPS=1 npm ci
```

## 访问统计与加载错误

埋点沿用「名画在哪里」的 Umami Cloud 方案。构建时设置 `VITE_UMAMI_WEBSITE_ID`、`VITE_UMAMI_SCRIPT_URL=https://cloud.umami.is/script.js` 和 `VITE_UMAMI_DOMAINS=anonbug.github.io`；ID 和域名均为公开配置，不使用 API 密钥。可在 CI 环境或 `.env.production.local` 提供，修改后重新构建部署。缺少配置、本地开发、域名不匹配、DNT 开启或访客已退出时均不加载统计脚本。即使统计服务被拦截或超时，也不影响画廊浏览。

`src/analytics.ts` 负责脚本加载、最多20项的异步队列、事件发送与退出；`src/analytics-pages.ts` 只从馆藏和展厅目录生成虚拟页面，不读取浏览器的查询参数或任意哈希。关闭自动页面/点击采集，由应用状态主动上报：

| 页面 | 统计路径 |
| --- | --- |
| 展厅（初始、步行跨厅、门洞导航、直接切换） | `/art-gallery/#/halls/<id>` |
| 展厅选择面板 | `/art-gallery/#/halls` |
| 高清绘画、上一幅/下一幅 | `/art-gallery/#/artworks/<id>/view` |
| 雕塑细看 | `/art-gallery/#/sculptures/<id>/view` |
| 从展厅打开作品介绍 | `/art-gallery/#/artworks/<id>/info` 或 `/art-gallery/#/sculptures/<id>/info` |

查看器内的介绍、帮助、缩放和诊断不增加页面浏览量。连续相同页面去重，返回已访问的展厅或作品正常计一次；同一次操作内关闭面板和换厅合并为最终状态。路径是统计标识，不是可直接导航的深链接。

| 自定义事件 | 触发与字段 |
| --- | --- |
| `gallery_enter` | 点击开始/继续漫游按钮；`hall`，不代表指针锁定一定成功 |
| `gallery_hall_preview` | 主动选择另一张展厅卡；`hall` |
| `gallery_hall_select` | 点击前往展厅；`hall` |
| `gallery_info_open` | 打开作品介绍；`kind`、`artwork`、`source` |
| `gallery_help_open` | 打开操作帮助 |
| `gallery_viewer_error` | 绘画 DZI、瓦片、超时或雕塑载入失败；`kind`、`artwork`、`stage`，可用时附 `status` |
| `gallery_viewer_recovered` | 同轮失败瓦片全部自动恢复；`kind`、`artwork`、`stage=tile` |

事件保留触发时的页面。`artwork` 为「作品名 [目录ID]」，`hall` 为厅名；不传每张瓦片、资源完整地址、原始报错、鼠标坐标或连续移动轨迹。同轮瓦片错误只报一次，恢复后再次失败或手动重新加载可以开启新一轮。HTTP `0` 可能是网络、CORS 或请求中断，不能仅靠它认定网速问题；具体错误继续在本地诊断面板查看。统计不保证离页前送达，也不代替资源监控。

当前 `.env.production` 保存公开配置，沿用「名画在哪里」的 Umami 站点 `8eb9eaf5-f557-4262-aefe-f3ea7aeada0a`，无需额外站点名额。[打开统计看板](https://cloud.umami.is/analytics/us/websites/8eb9eaf5-f557-4262-aefe-f3ea7aeada0a)，按 URL 包含 `/art-gallery/` 筛选画廊，并用 `gallery_` 前缀区分事件；未筛选的总览包含两个项目。以后使用独立站点，只需替换 ID。访客可在「? → 访问统计说明」关闭本浏览器统计；`umami.disabled` 与同域名的名画项目共用，存储不可用时仍会停用本次访问。页面说明数据保存在美国区域、访客数为去重估算，不提供屏幕或操作回放。

## 交互行为

- 电脑：首次点击「开始漫游」启用原生鼠标锁定并隐藏箭头；上下左右移动鼠标看向，WASD / 方向键移动。中心准星既是视线中心，也是点击位置。按 Esc 释放鼠标并暂停漫游，点击展厅继续。打开介绍或高清也会释放鼠标；点击关闭返回展厅时直接恢复漫游，按 Esc 关闭则保持暂停。手机保留摇杆、拖动和直接点按。
- 手机：左下圆形摇杆移动，偏移大小决定速度；其它区域单指拖动转向。向右拖时视线向左，向下拖时视线向上。
- 点击画面或画框：电脑瞄准中心准星点击，手机直接点按；第一次走到作品前，到达后再次点同一幅，打开高清看画。进入/恢复鼠标锁定的首次点击不会触发作品。
- 移动速度：键盘/摇杆步行维持 2.65 米/秒；点击地板使用 6 米/秒；点击画作靠近使用 12 米/秒，同厅和跨厅统一按实际路线长度计算过渡时长，并保留平滑起步与减速。近距离保留很短的动画下限，避免视角突跳。
- 点击地板：电脑用中心准星看向地板，出现柔和光圈时点击，平滑走到该位置；途中可继续环顾或点击新的位置。手机可直接点按地板。WASD / 方向键、摇杆、触屏拖动、Esc、失焦或打开面板会停止自动行走；光圈仅显示在边界内可选的空地，不出现在长凳上或下方。
- 到达画作后，鼠标转向或触屏原地环顾保持驻足审视；再次瞄准同一幅画点击可直接打开高清。WASD / 方向键、摇杆或点击地板离开驻足位置时回到自由漫游；Esc暂停、失焦或打开面板保留已完成的审视状态。走近动画期间桌面鼠标看向暂时暂停，触屏拖动或 Esc 可停止到达动画。重复选择会从当前相机姿态重新平滑过渡。
- 画框右下的米白展签打开中文介绍。高清层也提供「作品介绍」，始终在画布上方，可滚动和关闭。
- 高清层：滚轮 / 双指缩放、拖动平移；提供上一幅、下一幅、缩放与全画按钮。
- 进入高清细看即显示左下角画幅位置小地图，点击或拖动小地图可定位当前画幅区域。
- 统一使用默认高清瓦片，取消「查看原画」切换；放大、平移、小地图和全画复位照常可用。
- 展厅默认只显示品牌和右上操作按钮；顶部馆藏信息、左侧展览介绍和底部作品导航已移除。驻足操作面板按需出现，手机摇杆位于左下角。
- 右上「诊断」可开关版本、相机与高清状态，包括作品、图源、容器尺寸、缩放、待完成瓦片请求和加载/错误事件。

## 资源与高清稳定性

当前展品按1 MB（1,000,000字节）下限筛选，优先采用原始画源大小；旧作品缺少原文件记录时采用现有最高分辨率完整图。逐件撤展依据见`docs/image-size-selection.json`，缩略图和单张瓦片不参与筛选。

JavaScript 运行依赖通过 npm 安装，构建后由 Pages 提供；图像、DZI、瓦片、雕塑和 Draco 解码器由 OSS 提供。字体采用操作系统本地中文字体栈（PingFang SC、Microsoft YaHei 等），无远程字体请求。外部来源链接仅在用户主动查看来源时访问。

每幅画具有：

1. `far.webp / medium.webp / near.webp`：长边约 640、1600、3000 像素，不放大较小原图，每个完整文件 ≤ **3,000,000 字节**。展厅按距离、投影尺寸选择级别，替换时释放旧 GPU 纹理。
2. `detail.webp`：默认细看完整源 ≤ **20,000,000 字节**，对应 `detail.dzi` 与 `detail_files/`。20 MB 不指所有瓦片的累计大小。
3. 不再生成或发布额外 `original.dzi / original_files/`；原始输入文件保留在本地，来源尺寸仍记录在 `sourceWidth/sourceHeight`。

DZI 为每层减半、512 像素瓦片、1 像素重叠的金字塔。浏览器只请求当前视野/级别所需瓦片，没有单张巨图 CSS 放大路径。

OpenSeadragon 强制 Canvas drawer、DPR=1（包含横竖屏变化后），缓存最多100张瓦片、并发4、最大1.5倍原始像素缩放。关闭、重开和换作品都会销毁旧 viewer，清理 DOM、事件、超时和待完成瓦片 XHR。介绍面板可暂时覆盖查看器而无需创建新实例。容器 resize、orientationchange 和后台恢复均触发尺寸/绘制更新。加载超时、DZI/瓦片失败有显式提示和重试。逐张记录失败瓦片，自动重试恢复后清除错误提示；其他瓦片成功不会掩盖尚未恢复的失败。诊断记录失败数量、瓦片层级/坐标和 HTTP 状态，便于区分网络中断与源站错误。

Three.js 的像素比上限1.6；每幅画只保留当前展示纹理，高清层开启时暂停展厅绘制。中央长凳只装饰，不参与碰撞；绘画厅墙内保留1.25米、雕塑厅1米活动边距，门洞净宽按4.4/3.2/3米分配，按0.28米身体半径留宽。键盘、摇杆通过连续可行走区域约束；地板点击与驻足自动行走跨厅时经过门口，墙体参与射线遮挡。回到观赏点只重置当前展厅。驻足保持1.65米眼高，按原作宽高、视场角、屏幕比例和控件占用留白计算距离，视线对准画心。

中心瞄准画作或展签时，细金色描边淡入，中心光点展开呼吸提示；移开淡出，Esc或打开面板立即清除。系统减少动态效果设置会关闭动画。提示复用单个无光照网格，无额外灯光或后处理。

实时画作照明共用固定4盏射灯，优先分配给视野内的作品；转向或跨厅不会增删灯光、触发不同灯数的着色器编译。相邻展厅只在门洞进入视野时绘制，门洞内保留双厅。墙面、线脚、灯轨按材质合并；远处画框只画主体，靠近时恢复雕花、珠饰。Esc暂停后的静止画面按需重绘，图片完成或窗口变化仍会更新；高清层和后台停止展厅绘制。性能采样记录见`docs/render-performance.json`。

## 新增画作与生成瓦片

将完整原始文件放在 `originals/`（已忽略于 Git），不要用缩略图冒充原图。先建立作品信息 JSON，例如 `originals/my-painting.json`：

```json
{
  "title": "作品中文名",
  "originalTitle": "Original title",
  "author": "作者",
  "date": "年代待确认",
  "dimensions": "80 × 60 厘米（高 × 宽，无框）",
  "physicalSize": {
    "heightCm": 80,
    "widthCm": 60,
    "source": "https://提供该尺寸的馆藏页面",
    "checkedAt": "2026-10-24"
  },
  "medium": "材料待确认",
  "collection": "馆藏归属待确认",
  "displayStatus": "当前实际陈列位置待确认",
  "description": "中文简介",
  "looking": "建议观察的细节",
  "source": "https://具体来源文件页",
  "originalUrl": "https://实际取得的源图",
  "credit": "画家 / 数字图像提供者",
  "license": "许可待确认",
  "licenseStatus": "许可待确认"
}
```

执行：

```bash
npm run images -- originals/my-painting.jpg my-painting originals/my-painting.json
npm run artwork:add -- my-painting north 3.5
npm run assets:check:local  # 需要完整的本地资源副本
# 将 public/assets/ 上传到新的 OSS release/assets/，更新 VITE_ASSET_BASE_URL
npm run assets:check
npm run build
```

第一条会应用 EXIF 方向，建立临时无损母版，生成多尺寸 WebP、≤20MB 细看源、单套细看 DZI，输出完整像素/字节/路径清单到作品 `metadata.json`。在 WebP 单边16383像素编码限制内优先维持原始像素，尝试94/90/86/82质量，仍超限才逐步缩小。原始文件始终保留，重复执行将旧输出移动至 `originals/generated-backups/`，不覆盖或删除用户输入。

第二条将生成清单加入 `src/data/artworks.json`，或更新同 ID 项。参数依次是：作品ID、墙、沿墙位置（米）、画心离地高度（米，可省略，按原作尺寸自动选择）。元数据必须包含有来源的 `physicalSize`；脚本不再接受任意展示高度。可使用 `north / south / east / west`。沿墙位置以墙中心为零，按各墙自己的局部横轴排列；需预留画框及右下展签位置，避免重叠。

生成的 `public/assets/` 不会进入 Git 或 Pages。新增作品后先将完整资源上传至新的 OSS release（保留 `assets/...` 目录结构），再更新资源根地址并执行远程检查。不要覆盖使用 immutable 缓存的旧 release。

随后可以直接编辑 `src/data/artworks.json` 调整墙面、挂画位置、介绍、来源与许可。更正原作尺寸时同步更新 `physicalSize`、供展签显示的 `dimensions` 与相应批量导入目录，避免再次导入时恢复旧值。图像宽高和像素密度只用于图像资源与清晰度选择，实体画面宽高以 `physicalSize` 为准。

2026-10-24尺寸核对：补齐《大卫与约拿单》73×61.5厘米、《红衣老人肖像》108×86厘米、《圣家族与天使》117×91厘米；《蒙娜丽莎》依[卢浮宫目录](https://collections.louvre.fr/ark:/53355/cl010062370)采用79.4×53.4厘米（旧记录为77×53）；《鱼摊》依[冬宫目录](https://www.hermitagemuseum.org/digital-collection/48298)采用207×341厘米；《码头市场》依[NCMA现行教育目录](https://learn.ncartmuseum.org/artwork/market-scene-on-a-quay/)采用201.5×343.5厘米（旧ArtNC记录宽342.9厘米）。全部数据明确采用高×宽、无框口径，各作品尺寸来源可从作品介绍打开。不同目录测量与数字图像裁边可能有细微差别，项目采用各条 `physicalSize.source` 记录的口径。

对现有本地 DZI 的导入，无需重新生成：复制相应作品目录和清单，将路径设为 `/assets/artworks/<id>/...`，再添加配置即可。直接使用细看 DZI，避免额外生成超高分辨率金字塔。脚本不自动下载和推断未知许可。

## 架构与主题扩展

- `src/data/artworks.json`：独立作品信息、资源级别与挂画位置。
- `src/data/stories.json`：按作品ID维护背景故事；每项包含`title`、`paragraphs`段落、`sources`（`label`/`url`）与`checkedAt`核查日期。在此增加同ID条目即可显示于展厅和高清层的作品介绍。正文保存在本地，阅读不依赖外部请求；资料链接按需打开。史料事实与观看解读需区分，不替未知人物或创作动机补编故事。
- `src/data/theme.ts`：主题名、艺术家、博物馆、房间尺寸/墙色、初始相机与空间说明。`lighting` 配置环境光、主光、射灯颜色/亮度，以及轨道距墙和距顶距离；每幅作品记录灯具位置与灯束范围，实时照明由固定4盏射灯池分配。换主题时修改此配置并替换作品数据，渲染器不依赖冬宫专属接口。
- `src/gallery.ts`：Three.js 展厅、画框展签、LOD、碰撞边界、驻足动画与指针输入。
- `src/museum-layout.mjs`：五个展厅与居中薄墙门洞的共享尺寸、可行走区域、连续移动边界与门口路径规划。
- `src/render-budget.ts`：门洞视野剔除、静态建筑合批与固定数量画作射灯池；合批保留独立墙面拾取代理及其世界坐标。
- `docs/market-hall-catalog.json`：第二厅四幅冬宫市场画的策展信息、图源、作者、2倍展示倍率与陈列位置；暂移作品保存在 `docs/market-hall-reserve.json`。
- `scripts/import-market-hall.mjs`：复用研究会话下载目录导入第二厅资源，补充作品从`originals/market-hall/`读取；再次运行只同步已有作品信息，保留已生成图像。
- `src/artwork-label.ts`：象牙色薄卡展签，按作者、渐淡金线、宋体作品名、年代及尺寸排版；长文本自动适配，本地字体就绪后重绘。卡片具有实体薄边、贴墙阴影与受光材质，正面仍是作品介绍的点击目标。
- `src/floor-marker.ts`：中心射线地板瞄准与已选目的地共用的柔和光圈纹理及呼吸动画；自动行走与拾取优先级由 `src/gallery.ts` 管理。
- `src/bench.ts`：深色木框皮革长凳，包含弧面分块坐垫、包边、铜钉、车旋支脚与横撑；本地生成木纹、皮革凹凸和接地阴影，按材质合并几何并实例化铜钉。
- `src/ornate-frame.ts`：胡桃木凹面与旧金雕花框、密纹、叶饰、珠边和角花；本地生成木纹、旧金斑驳、凹凸及粗糙度/金属度贴图，复用材质并用实例化几何绘制浮雕。主题`frame`配置画框宽度比例及上下限，驻足距离和展签位置随框宽调整。
- `src/navigation.mjs`：距离、转向、摇杆约束与两步点击判定。
- `src/pointer-look.mjs`：桌面原生鼠标锁定、相对位移、中心点击通知及 Esc / 失焦 / 面板暂停生命周期；独立事件回归测试不依赖 WebGL。
- `src/viewer.ts`：独立 OpenSeadragon 生命周期、请求取消、诊断与错误重试。
- `src/main.ts / style.css`：HTML 介绍层、驻足操作、摇杆与响应式界面。
- `scripts/`：可重复的图片处理、画作导入和资源验证。

## 来源与已知限制

先检查了 [art-history-museum](https://github.com/justdataplease/art-history-museum) 的 README 和 Gallery 组件，参考漫游/审视/展签思路，代码独立实现。空间参考 [冬宫官方全景 node172](https://pano.hermitagemuseum.org/newpano/en/main/#node172)，补充馆藏信息来自 [Commons 冬宫伦勃朗馆藏类别](https://commons.wikimedia.org/wiki/Category:Paintings_by_Rembrandt_in_the_Hermitage) 及每幅作品文件页。来源清单见 `docs/sources.json`。

- 展厅空间、布画和灯光为适合浏览器漫游的近似设计，非精确测绘复原；当前尺寸与陈列数量见上方「当前展厅与启动流程」。
- 官方全景配置的历史拍摄时间是2011年，不是2026年的陈列清单。馆藏归属与现行254号厅展出明确区分，后者统一待确认。
- 《卸下十字架》的所用 Commons 文件页归属为伦勃朗工作室；界面保留该表述及不同归属的核查说明。
- 大部分图片优先复用用户提供的衍生图/瓦片；原有完整高分辨率母图不在项目内。保存了旧元数据快照，图源文件的密码学对应关系未重新证明。
- 《大卫与约拿单》另取得3344×4000源图，并保留原1920×2297版本于 `originals/generated-backups/`。
- 本次通过桌面浏览器检查了桌面与手机尺寸，**没有真实手机测试，也没有真实双指触摸或 iOS/Safari 测试**。不将尺寸模拟和鼠标指针测试称为手机验证。具体结果见 [基础验证](verification.md)、[文艺复兴展厅验证](renaissance-verification.md)和[奈费尔提蒂展厅验证](nefertiti-verification.md)。
