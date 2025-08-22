/**
 * 函数引用图生成工具
 * 分析指定目录下的JavaScript文件，生成函数调用关系的Mermaid图表
 *
 * @description 分析指定目录下的JavaScript文件，生成函数调用关系的Mermaid图表
 * @author [LahmYing]
 * @version 1.0.0
 * @license MIT
 */

const fs = require("fs");
const path = require("path");
const { transform } = require("@babel/core");
const traverse = require("@babel/traverse").default;
const { execSync } = require("child_process");
const { targetDir, nodeSpacing, rankSpacing } = require("./config");

/**
 * 输出的 Mermaid 文件路径
 * @type {string|undefined}
 */
let outputMermaidFile;

/**
 * 文件名限制字符串
 * 可选：限制文件名包含特定字符串的文件，默认为空（不限制）
 * @type {string}
 * @default ""
 */
let _fileNameLimit = "";

/**
 * Babel配置选项
 * 用于解析和转换JavaScript代码，支持最新语法特性
 *
 * @typedef {Object} BabelOptions
 * @property {Object} parserOpts - 解析器选项
 * @property {string} parserOpts.sourceType - 源码类型
 * @property {string[]} parserOpts.plugins - 解析器插件
 * @property {string[]} plugins - 转换插件
 * @property {boolean} ast - 是否生成 AST
 * @property {boolean} code - 是否生成代码
 */
const babelOptions = {
  parserOpts: {
    sourceType: "unambiguous",
    plugins: ["classPrivateProperties", "classPrivateMethods"], // 启用私有字段/方法语法支持
  },
  plugins: [
    // 转换插件（用于 AST 遍历兼容性）
    "@babel/plugin-proposal-class-properties",
    "@babel/plugin-proposal-private-methods",
    "@babel/plugin-proposal-private-property-in-object",
  ],
  ast: true,
  code: false, // 不生成代码
};

/**
 * 获取指定目录下的所有JavaScript文件路径
 *
 * @function getAllJSFiles
 * @param {string} dir - 指定的目录路径
 * @param {Object} [options] - 搜索选项
 * @param {boolean} [options.deep=false] - 是否递归查找子目录
 * @param {string} [options.fileNameLimit=''] - 文件名过滤字符串，仅包含此字符串的文件会被匹配
 * @returns {string[]} 包含所有JS文件路径的数组
 * @throws {Error} 读取目录失败时抛出错误
 */
function getAllJSFiles(dir, { deep = true, fileNameLimit = "" } = {}) {
  let files = [];
  try {
    const items = fs.readdirSync(dir);
    console.log(`正在解析目录: ${dir}`);
    for (const item of items) {
      const fullPath = path.join(dir, item);
      const stat = fs.statSync(fullPath);
      if (stat.isDirectory()) {
        if (deep) {
          files = files.concat(getAllJSFiles(fullPath, { deep, fileNameLimit }));
        }
      } else if (path.extname(fullPath) === ".js") {
        let fileName = path.basename(fullPath);
        if (!fileNameLimit || fileName.includes(fileNameLimit)) {
          console.log(`发现 JS 文件: ${fullPath}`);
          files.push(fullPath);
        }
      }
    }
  } catch (error) {
    console.error(`读取目录失败: ${dir}\n错误:`, error.message);
  }
  return files;
}

/**
 * 处理不同类型的函数调用表达式
 *
 * @function handleCallExpression
 * @param {Object} node - CallExpression 节点
 * @param {string} caller - 调用者函数名
 * @param {Map} functionMap - 函数调用关系映射
 * @returns {void}
 */
function handleCallExpression(node, caller, functionMap) {
  const callee = node.callee;

  if (callee.type === "Identifier") {
    const calleeName = callee.name;
    if (caller && functionMap.has(caller)) {
      functionMap.get(caller).calls.add(calleeName);
    }
    if (!functionMap.has(calleeName)) {
      functionMap.set(calleeName, { calledBy: new Set(), calls: new Set() });
    }
    functionMap.get(calleeName).calledBy.add(caller);
  } else if (
    callee.type === "MemberExpression" &&
    callee.object.type === "ThisExpression" &&
    callee.property.type === "Identifier"
  ) {
    // 处理类方法内部调用 this.methodName 的情况
    const calleeName = callee.property.name;
    if (caller && functionMap.has(caller)) {
      functionMap.get(caller).calls.add(calleeName);
    }
    if (!functionMap.has(calleeName)) {
      functionMap.set(calleeName, { calledBy: new Set(), calls: new Set() });
    }
    functionMap.get(calleeName).calledBy.add(caller);
  } else if (
    callee.type === "MemberExpression" &&
    callee.object.type === "Identifier" &&
    callee.property.type === "Identifier"
  ) {
    // 处理对象方法调用 testInstance.methodName 的情况
    const calleeName = callee.property.name;
    if (caller && functionMap.has(caller)) {
      functionMap.get(caller).calls.add(calleeName);
    }
    if (!functionMap.has(calleeName)) {
      functionMap.set(calleeName, { calledBy: new Set(), calls: new Set() });
    }
    functionMap.get(calleeName).calledBy.add(caller);
  } else if (
    callee.type === "MemberExpression" &&
    callee.object.type === "Identifier" &&
    callee.property.type === "Literal" &&
    typeof callee.property.value === "string"
  ) {
    // 处理计算属性方法调用 testInstance['methodName'] 的情况
    const calleeName = callee.property.value;
    if (caller && functionMap.has(caller)) {
      functionMap.get(caller).calls.add(calleeName);
    }
    if (!functionMap.has(calleeName)) {
      functionMap.set(calleeName, { calledBy: new Set(), calls: new Set() });
    }
    functionMap.get(calleeName).calledBy.add(caller);
  } else if (
    callee.type === "MemberExpression" &&
    callee.object.type === "Identifier" &&
    callee.property.type === "Identifier"
  ) {
    // 处理通过变量访问方法的场景 testInstance[methodName]
    // 这种情况我们无法在静态分析中确定具体调用的方法名
    // 可以记录一个通用的调用关系或者跳过
    // 为了简化处理，我们记录变量名作为调用关系
    const calleeName = callee.property.name;
    if (caller && functionMap.has(caller)) {
      functionMap.get(caller).calls.add(calleeName);
    }
    if (!functionMap.has(calleeName)) {
      functionMap.set(calleeName, { calledBy: new Set(), calls: new Set() });
    }
    functionMap.get(calleeName).calledBy.add(caller);
  }
}

/**
 * 分析AST并提取函数调用关系
 *
 * @function analyzeFunctionCalls
 * @param {Object} ast - 由Babel解析生成的抽象语法树
 * @returns {Map} 函数调用关系映射，键为函数名，值包含调用者(calledBy)和被调用者(calls)集合
 */
function analyzeFunctionCalls(ast) {
  const functionMap = new Map(); // 存储函数定义和调用关系
  const callStack = [];

  traverse(ast, {
    // 📌 记录函数定义（支持函数声明、函数表达式、箭头函数）
    FunctionDeclaration({ node }) {
      const name = node.id.name;
      functionMap.set(name, { calledBy: new Set(), calls: new Set() });
    },
    FunctionExpression({ node }) {
      if (node.id && node.id.name) {
        const name = node.id.name;
        functionMap.set(name, { calledBy: new Set(), calls: new Set() });
      }
    },
    ArrowFunctionExpression({ node }) {
      if (node.id && node.id.name) {
        const name = node.id.name;
        functionMap.set(name, { calledBy: new Set(), calls: new Set() });
      }
    },
    ClassMethod({ node }) {
      const name = node.key.name;
      functionMap.set(name, { calledBy: new Set(), calls: new Set() });
    },
    // 📌 记录函数调用
    CallExpression({ node }) {
      const caller = callStack[callStack.length - 1];
      handleCallExpression(node, caller, functionMap);
    },
    // 📌 跟踪当前函数调用栈
    enter({ node }) {
      if (node.type === "FunctionDeclaration" && node.id && node.id.name) {
        callStack.push(node.id.name);
      } else if (node.type === "FunctionExpression" && node.id && node.id.name) {
        callStack.push(node.id.name);
      } else if (node.type === "ArrowFunctionExpression" && node.id && node.id.name) {
        callStack.push(node.id.name);
      } else if (node.type === "ClassMethod" && node.key && node.key.name) {
        callStack.push(node.key.name);
      }
    },
    exit({ node }) {
      if (node.type === "FunctionDeclaration" && node.id && node.id.name) {
        callStack.pop();
      } else if (node.type === "FunctionExpression" && node.id && node.id.name) {
        callStack.pop();
      } else if (node.type === "ArrowFunctionExpression" && node.id && node.id.name) {
        callStack.pop();
      } else if (node.type === "ClassMethod" && node.key && node.key.name) {
        callStack.pop();
      }
    },
  });

  return functionMap;
}

/**
 * 根据函数调用关系生成Mermaid图表代码
 *
 * @function generateMermaidGraph
 * @param {Map} functionMap - 函数调用关系映射
 * @param {Object} [options] - 图表配置选项
 * @param {number} [options.nodeSpacing] - 节点水平间距
 * @param {number} [options.rankSpacing] - 节点垂直间距
 * @returns {string} Mermaid图表的字符串表示
 */
function generateMermaidGraph(functionMap, options = {}) {
  const { nodeSpacing, rankSpacing } = options;
  const mermaidLines = ["graph TD"];

  // 添加配置行以调整节点间距
  nodeSpacing &&
    rankSpacing &&
    mermaidLines.push(
      `    %%{init: {'flowchart': {'nodeSpacing': ${nodeSpacing}, 'rankSpacing': ${rankSpacing}}}}%%`
    );

  console.log("开始生成 Mermaid 图...");
  for (const [func, info] of functionMap.entries()) {
    for (const call of info.calls) {
      mermaidLines.push(`    ${func} --> ${call}`);
    }
  }
  return mermaidLines.join("\n");
}

/**
 * 主函数 - 协调整个分析和图表生成流程
 *
 * @function main
 * @returns {void}
 */
function main() {
  // 验证路径
  console.log(`目标文件夹路径: ${targetDir}`);
  if (!fs.existsSync(targetDir)) {
    console.error(`路径不存在: ${targetDir}`);
    process.exit(1);
  }

  // 📁 读取所有 JS 文件
  const files = getAllJSFiles(targetDir, { fileNameLimit: _fileNameLimit });
  if (files.length === 0) {
    console.error(`未找到任何 .js 文件`);
    process.exit(1);
  }

  // 🧠 分析函数调用关系
  const allFunctionMap = new Map();
  for (const file of files) {
    try {
      const code = fs.readFileSync(file, "utf8");
      const result = transform(code, babelOptions);
      const functionMap = analyzeFunctionCalls(result.ast);

      // 合并所有文件的函数关系
      for (const [name, info] of functionMap.entries()) {
        if (!allFunctionMap.has(name)) {
          allFunctionMap.set(name, { calledBy: new Set(), calls: new Set() });
        }
        for (const caller of info.calledBy) {
          allFunctionMap.get(name).calledBy.add(caller);
        }
        for (const callee of info.calls) {
          allFunctionMap.get(name).calls.add(callee);
        }
      }
    } catch (error) {
      console.error(`解析失败: ${file}\n错误:`, error.message);
      console.error(`代码片段: ${code.slice(0, 100)}...`);
    }
  }

  // 生成 Mermaid 图并写入文件
  outputMermaidFile = path.resolve(
    __dirname,
    `${_fileNameLimit || "function-dependency-mermaid"}.txt`
  );
  // 使用配置的间距生成 Mermaid 图
  const mermaidGraph = generateMermaidGraph(allFunctionMap, { nodeSpacing, rankSpacing });
  fs.writeFileSync(outputMermaidFile, mermaidGraph, "utf8");
  console.log(`Mermaid 图已生成到: ${outputMermaidFile}`);

  // 自动更新 mermaid-diagram.html
  const htmlFilePath = path.resolve(__dirname, "mermaid-diagram.html");
  let htmlContent = fs.readFileSync(htmlFilePath, "utf8");

  // 替换 mermaid 图内容
  const mermaidStart = '<div class="mermaid">';
  const mermaidEnd = "</div>";
  const startIndex = htmlContent.indexOf(mermaidStart);
  const endIndex = htmlContent.indexOf(mermaidEnd, startIndex);

  if (startIndex !== -1 && endIndex !== -1) {
    const beforeMermaid = htmlContent.substring(0, startIndex + mermaidStart.length);
    const afterMermaid = htmlContent.substring(endIndex);
    htmlContent = beforeMermaid + "\n" + mermaidGraph + "\n    " + afterMermaid;
    fs.writeFileSync(htmlFilePath, htmlContent, "utf8");
    console.log("mermaid-diagram.html 已更新");

    // 自动打开 HTML 文件
    const { spawn } = require("child_process");
    const platform = process.platform;
    if (platform === "win32") {
      // Windows
      spawn("cmd", ["/c", "start", htmlFilePath], { shell: true });
    } else if (platform === "darwin") {
      // macOS
      spawn("open", [htmlFilePath]);
    } else {
      // Linux
      spawn("xdg-open", [htmlFilePath]);
    }

    console.log("已尝试打开 mermaid-diagram.html");
  } else {
    console.error("未能在 HTML 文件中找到 mermaid 图标签");
  }
}

// 执行主函数启动程序
main();
