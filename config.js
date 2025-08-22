/**
 * 配置文件
 * @file config.js
 */

const path = require("path");

/**
 * 目标目录路径
 * @constant {string}
 * @default __dirname
 */
const targetDir = path.join(__dirname, "test"); // 只分析 test 目录下的文件

/**
 * Mermaid 图表节点水平间距
 * @constant {number}
 * @default 50
 */
const nodeSpacing = 50;

/**
 * Mermaid 图表节点垂直间距
 * @constant {number}
 * @default 50
 */
const rankSpacing = 50;

module.exports = {
  targetDir,
  nodeSpacing,
  rankSpacing
};