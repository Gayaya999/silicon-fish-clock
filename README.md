# 硅鱼时钟

一款住在透明像素鱼缸里的桌面任务计时器。

<img width="2776" height="1178" alt="image" src="https://github.com/user-attachments/assets/14f1d32c-a7c2-4fb8-85b5-47956517a75c" />
<img width="2790" height="1322" alt="image" src="https://github.com/user-attachments/assets/99413d6f-34ee-4c44-8e33-f29c7922905a" />
<img width="2822" height="1300" alt="image" src="https://github.com/user-attachments/assets/ff22a028-3099-4454-a48b-5e8939ac2a9f" />

硅鱼会在鱼缸中自由游动。任务创建、步骤拆分、时间分配和倒计时显示在鱼缸下方，不遮挡缸内生态。它不是一条被进度条控制的鱼，而是一只偶尔提醒你回到任务的桌面伙伴。

## 特性

- 黑白 1-bit 像素鱼缸，使用冰川浅蓝显示当前状态
- 任务输入、自动拆分、总时长选择和逐步骤时间分配
- 独立环节倒计时、暂停、完成、返回和加时
- 鱼缸水位同步显示剩余时间
- 像素鱼在缸内独立自由游动、转身和冒泡
- 电脑闲置两分钟后播放声音并显示约十秒任务提醒
- 创建任务时自动展开，开始计时后自动缩小
- 支持拖动窗口以及通过四边、四角自由缩放
- 靠近屏幕边缘时自动收起，悬停后重新展开
- 任务完成后显示计划时间与实际用时

## 运行环境

- macOS
- Node.js 18 或更高版本
- npm

## 本地运行

```bash
npm install
npm start
```

开发模式：

```bash
npm run dev
```

## 使用流程

1. 点击鱼缸下方的任务入口。
2. 输入今天要完成的事情。
3. 确认或编辑拆分后的步骤。
4. 选择总时长并为各步骤分配时间。
5. 开始计时，窗口自动回到紧凑状态。
6. 根据需要暂停、加时或完成当前步骤。
7. 完成全部步骤后查看时间复盘。

## 项目结构

```text
.
├── main.js             # Electron 主进程、窗口、贴边和空闲检测
├── preload.js          # 安全的渲染进程 IPC 接口
├── renderer/
│   ├── index.html      # 鱼缸及任务界面
│   ├── style.css       # 像素视觉和窗口状态
│   ├── app.js          # 任务状态机与交互
│   ├── fish.js         # 像素鱼绘制
│   ├── sounds.js       # Web Audio 像素音效
│   └── splitter.js     # 任务拆分逻辑
├── 文档.svg            # 鱼缸源图形
├── PRODUCT.md          # 产品定义
├── DESIGN.md           # 设计规范
└── 宣传文档.md          # 中文宣传文案
```

## 设计原则

- 鱼缸是产品本身，而不是普通效率软件的装饰皮肤。
- 任务内容位于鱼缸下方，保持玻璃区域透明、安静。
- 黑白负责结构，浅蓝只表达进度、焦点和当前状态。
- 平时保持低打扰，需要用户回来时才产生动作和声音。

更完整的产品介绍见 [宣传文档.md](./宣传文档.md)，设计说明见 [DESIGN.md](./DESIGN.md)。

## 开源协议

[MIT License](./LICENSE)

