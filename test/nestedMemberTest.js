// 测试嵌套 MemberExpression 和其他复杂场景
class TestNestedClass {
  initialize() {
    console.log('Initializing...');
    return this;
  }
  
  processData() {
    console.log('Processing data...');
  }
  
  setupData() {
    console.log('Setting up data...');
  }
}

function mainFunction() {
  const testInstance = new TestNestedClass();
  
  // 嵌套 MemberExpression 调用
  testInstance.initialize().processData();
  
  // 通过变量访问方法
  const methodName = 'setupData';
  testInstance[methodName]();
  
  // 更复杂的嵌套调用
  const result = testInstance.initialize();
  result.processData();
}

mainFunction();