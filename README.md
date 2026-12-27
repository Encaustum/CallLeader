# CallLeader 1.2

CallLeader 是一款 Windows 离线打 Call 练习工具。导入歌曲后可按曲名匹配应援编排，用 3D 角色跟练，也能调整动作、拍手节奏和喊点。

[使用说明](src/manual.txt) · [Call 本曲目表](Call本曲目表.md) · [动作编辑](src/editor.js)

## 曲库和编排

曲库可导入设备支持的 MP3、M4A、WAV、FLAC 等音频。点击「编排」可以从播放头切段。S 增加可单独练习的命名段落，N 在段落内部加动作，P 预览，Esc 返回。八拍格可选任意拍位，拍手按所在小节起算。上举以该动作的首个完整拍位为起点。导出的 JSON 不含音频。

对应 [MyGO!!!!! 应援指南](https://www.bilibili.com/video/BV1kHDXB1E5v?p=20) 的 39 项索引保存在 `src/catalog.js`。[曲目表](Call本曲目表.md) 中的 38 份 Call 本可离线使用。P23 原视频占位，P35–38 待校对，P39 为 TV Size。随附六首和另外五份已提供的音频按录音编排，其余 27 份以分 P 动作时间为依据，组合动作内部分界为估计值。正式版没有联网下载音频、编排和歌词的逻辑。

「对齐开头」 可在导入后手选分 P。选首拍、某次换动作或喊点，点「用当前时间」或手填秒数，应用到草稿再预览。首拍允许为负值，表示录音从中途开始。平移不改变歌词或动作间隔，遇到现场插段仍需分段校准。PPPH 采用三次拍手接举棒的四拍练习编排，动作背景见 [ASCII.jp](https://ascii.jp/elem/000/000/110/110688/index-3.html)。

| 文件 | 用途 |
| --- | --- |
| `src/guidePlans.js`、`src/templates.js`、`src/align.js` | 分 P 动作、套用编排和整体对齐 |
| `src/kokoro.js`、`src/repertoire.js` | 六首歌的起拍、变速、分段和动作 |
| `src/tracklines.js` | 新歌跟唱提示，另可在软件里导入带时间的 LRC |
| `src/timing.js`、`src/chart.js`、`src/rhythm.js` | 拍数与秒数双向换算、Call 本校验、动作落点 |
| `src/editor.js`、`src/cut.js`、`src/rhythmUI.js` | 波形、切段、撤销、拍手和上举控件 |
| `src/motion.js`、`src/stage.js`、`src/poses.js` | 实时动作、镜头与兼容模式 |
| `desktop/CallLeader.cs` | WebView2 本地桌面宿主和 JSON 导出 |

曲库保存在桌面用户目录 `%LOCALAPPDATA%\CallLeader\Profile` 内。导入歌曲使用 IndexedDB，编辑原配歌曲时保留原音频。浏览器版的存储独立。复制免安装包不会带走编辑记录，迁移时需导出 Call 本及另存原音乐。

## CallLeader/1

时间均为音频秒数。首个动作从 0 秒开始，后续起点严格递增。相邻动作自动衔接。拍数从第 0 拍开始编号，拍手字符串从左到右对应显示的 1 到 8。

```json
{
  "format": "CallLeader/1",
  "bpm": 120,
  "offset": 0,
  "cues": [
    {"at": 0, "section": "前奏", "action": "clap", "clap": "01010101"},
    {"at": 4, "action": "clap", "clap": "11111111"},
    {"at": 8, "section": "副歌", "action": "fast", "alt": "spin"},
    {"at": 16, "action": "lift", "lift": 4}
  ]
}
```

可选字段包括按拍号切换 BPM 的 `tempo` 数组、绝对秒数喊点 `hits`、喊词 `shout`、动作提示 `tip`、起跳 `launch` 和唱法 `sing`。上举周期 `lift` 取 8、4、2。分段变速示例见 P28。

## 本机构建与检查

使用 Windows x64 和 PowerShell 7。先运行 `.\tools\setup.ps1` 恢复依赖。仓库不含歌曲、封面、歌词、参考视频或安装包。说明中的六首随附歌曲仅指本地完整构建。

完整构建需将对应 `src/tracks.json` 校验值的六份 MP3 放到项目根目录，并在 `src/assets/` 放置同名键对应的 JPG，例如 `kokoro.jpg`、`p10.jpg`。可选的 `src/lyrics.local.json` 按分 P 编号保存歌词行，每行包括秒数、原文、读音和释义。也可以在界面导入自己的 LRC。

无需本地媒体即可用 Node.js 检查全部模板。

```powershell
.\.work\packages\esbuild\esbuild.exe tools/guide-matrix.js --bundle --platform=node --alias:three=./.work/packages/three/build/three.module.js --outfile=.work/matrix.cjs
node .work/matrix.cjs
```

准备好本地媒体后可构建桌面程序。打开 `CallLeader\CallLeader.exe` 即可使用。后两条命令用于准备测试素材及执行浏览器测试。

```powershell
.\tools\build.ps1
.\tools\desktop.ps1
.\tools\fixtures.ps1 -Ffmpeg 'ffmpeg.exe'
node tools/verify.cjs
```

浏览器测试需 Node、Playwright 和 Edge，添加 `--full` 可额外执行整首播放检查。修改角色后执行 `.\tools\assets.ps1 -Tool bake` 和 `.\tools\assets.ps1 -Tool model-export`，再运行构建。GLB 是带分件动画的预览模型，保留 13 条动作轨道。软件实际用音乐时间驱动角色。

打包运行 `.\tools\package.ps1 -File CallLeader-test.zip`，隔离解压验证运行 `.\tools\smoke-package.ps1 -Zip CallLeader-test.zip`。打包只包含清单里的程序、六首本地音乐、封面、离线动作图和说明。压缩包仅供本机使用。

本地测试记录保存在 `qa/`，运行 `node tools/checkguides.cjs` 可另行检查五首新增录音的导入与对齐。
