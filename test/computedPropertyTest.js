// 测试文件，包含计算属性方法调用

class TestComputedClass {
  constructor() {
    this.data = [];
  }

  initialize() {
    this['setupData']();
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
  // 调用类方法
  const testInstance = new TestComputedClass();
  testInstance['initialize']();
  console.log('Class data:', testInstance.getData());
}

// 启动程序
mainFunction();