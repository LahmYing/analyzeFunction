# 函数依赖分析器

此工具分析目录中的 JavaScript 文件，并生成显示函数依赖关系的 Mermaid 图表。

## 🌟 功能

- 分析 JavaScript 文件并提取函数调用关系
- 生成 Mermaid 图表以可视化函数依赖关系
- 自动更新 HTML 文件以显示最新图表
- 支持 ES6 模块和 CommonJS

## 🚀 安装

需要 Node.js 版本 20.19.4 或更高版本。

```bash
npm install
```

## 📖 使用方法

```bash
npm run analyze
```

这将分析 `test` 目录中的 JavaScript 文件并生成：

1. 包含 Mermaid 图表代码的 `function-dependency-mermaid.txt` 文件
2. 更新后的 `mermaid-diagram.html` 文件，其中包含渲染的图表

脚本执行后会自动打开 `mermaid-diagram.html` 文件以查看图表。

## ⚙️ 配置

### 目录配置

您可以修改 `config.js` 中的 `targetDir` 变量以分析不同的目录。

### 图表节点间距配置

您还可以调整生成的 Mermaid 图表中节点的水平和垂直间隔：

1. 在 `config.js` 中找到 `nodeSpacing` 和 `rankSpacing` 变量
2. 修改它们的值以调整间距：
   ```javascript
   const nodeSpacing = 100; // 节点水平间距
   const rankSpacing = 100; // 节点垂直间距
   ```
   - `nodeSpacing` 控制节点的水平间距（默认值：50）
   - `rankSpacing` 控制节点的垂直间距（默认值：50）
