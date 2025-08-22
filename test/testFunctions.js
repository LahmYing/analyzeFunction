// 测试文件，包含各种函数调用关系

class TestClass {
  constructor() {
    this.data = [];
  }

  initialize() {
    this.setupData();
    this.processData();
  }

  setupData() {
    // 初始化数据
    this.data = [1, 2, 3, 4, 5];
  }

  processData() {
    this.data = this.data.map(this.transformData);
  }

  transformData(item) {
    return item * 2;
  }

  getData() {
    return this.data;
  }
}

function mainFunction() {
  firstHelper();
  secondHelper();
  thirdHelper();
  
  // 调用类方法
  const testInstance = new TestClass();
  testInstance.initialize();
  console.log('Class data:', testInstance.getData());
}

function firstHelper() {
  utilityFunction();
}

function secondHelper() {
  utilityFunction();
  anotherUtility();
}

function thirdHelper() {
  // 独立函数，不调用其他函数
}

function utilityFunction() {
  // 基础工具函数
}

function anotherUtility() {
  utilityFunction();
}

// 启动程序
mainFunction();

// 创建类实例并调用方法
const testInstance = new TestClass();
testInstance.initialize();