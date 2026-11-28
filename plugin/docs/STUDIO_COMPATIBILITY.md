# 统一版工程兼容

## 标准 Remotion 2.1 项目

从已安装统一插件调用：

```sh
node scripts/framecode.mjs legacy-adopt --from /path/to/old --project /path/to/new
node scripts/framecode.mjs validate --project /path/to/new
```

目标工程路径必须不存在，父目录应已存在。CLI 将源代码与已核对的 2.1 模板指纹比较。通过后才创建副本，逐字节保留原 film.json（含镜头、帧数、播出参数、Score、字幕和音轨引用）与 local public 素材。旧工程保持不变。模板自带字体与依赖锁使用统一版本，移入同名原项目素材时保留项目版本。模板不会带入旧依赖缓存、项目设置、审批文件或审片结论。重建预演后按当前版本重做审片。跨镜头 Score 的输入仍按统一引擎全局时间解析，因此这是内容兼容检查，不承诺旧版画面逐像素相同。

带自定义 TS/TSX、修改过的构建文件、自定义注册场景或链接素材的工程不会自动迁入。保留原副本，审查必要的场景代码，按新工作流处理。已采用统一版项目模块的工程使用下节的版本迁移。

## 更早的兼容 Three.js 作品

原 `scripts/video.mjs` 和旧运行时仍在统一包内。只能在用户明确需要旧后端时使用。保留原版 [示例 brief](../examples/brief-lacan.json) 以展示兼容输入。旧 `plan.json` 转为 Remotion 时仍使用 `migrate --legacy OLD_PLAN --out NEW_FILM`，镜头等历史参数可追溯，不能保证原造型和运动一模一样。


## 接续 Alpha.4–Alpha.6 工程

在 Alpha.7 的解压插件目录运行：

```sh
node scripts/framecode.mjs project-upgrade --from OLD_PROJECT --project NEW_DIR
```

对于 CUSTOM/HYBRID，`OLD_PROJECT` 是含有 `remotion/` 和建构计划的工作区。对于独立参考工程，传直接包含 `film.json` 的目录。选择不存在的目标目录，CLI 核对历史发行包模板、锁文件与参考素材摘要后创建副本。新目录保留原 Film、public 素材、计划和项目模块。已存在并与 Film 匹配的 DirectorPlan 和 MotionIR 独立记录也会保留。构建写出 `PROJECT_UPGRADE.json`。

在新工程用新锁文件安装依赖。CUSTOM/HYBRID 重跑静态校验并冻结新执行清单，取得本轮批准后再执行取帧或渲染。迁移从全新模板建立工程，之前的执行批准、依赖缓存和审片结论仅供历史查阅。回滚时可直接用原项目和对应的原发行包。

已经修改模板组件、锁文件或额外构建配置的工程需要单独迁移。参考片段如使用了以前静默忽略的 Cue，先修正原参考输入再创建工程。

导演候选系列可单独迁移包含 film.json 的候选目录。旧候选清单包含绝对路径，需使用新工程生成新清单。
