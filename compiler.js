/**
 * 甲言编译器 - 递归下降一遍扫描编译器
 * 将甲言代码编译为JavaScript代码
 */

class 甲言编译器 {
  constructor(源代码) {
    this.源代码 = 源代码;
    this.位置 = 0;
    this.当前字符 = this.源代码[0];
    this.输出 = '';
    this.缩进级别 = 0;
    this.顶层定义 = []; // 跟踪顶层函数和变量名
  }

  // ===== 词法分析器 =====
  
  /**
   * 获取下一个字符
   */
  下一个字符() {
    this.位置++;
    if (this.位置 >= this.源代码.length) {
      this.当前字符 = null;
    } else {
      this.当前字符 = this.源代码[this.位置];
    }
  }

  /**
   * 查看下一个字符但不移动位置
   */
  查看字符(偏移 = 1) {
    const 位置 = this.位置 + 偏移;
    if (位置 >= this.源代码.length) {
      return null;
    }
    return this.源代码[位置];
  }

  /**
   * 跳过空白字符
   */
  跳过空白() {
    while (this.当前字符 && /\s/.test(this.当前字符)) {
      this.下一个字符();
    }
  }

  /**
   * 跳过注释
   */
  跳过注释() {
    if (this.当前字符 === '「' && this.查看字符() === '：') {
      // 找到注释开始
      this.下一个字符(); // 跳过 「
      this.下一个字符(); // 跳过 ：
      
      // 跳过注释内容直到找到 ：」
      while (this.当前字符) {
        if (this.当前字符 === '：' && this.查看字符() === '」') {
          this.下一个字符(); // 跳过 ：
          this.下一个字符(); // 跳过 」
          break;
        }
        this.下一个字符();
      }
      return true;
    }
    return false;
  }

  /**
   * 跳过空白和注释
   */
  跳过空白和注释() {
    while (true) {
      this.跳过空白();
      if (!this.跳过注释()) {
        break;
      }
    }
  }

  /**
   * 读取标识符
   */
  读取标识符() {
    if (this.当前字符 !== '「') {
      throw new Error(`期望标识符以「开始，但得到：${this.当前字符}`);
    }
    
    this.下一个字符(); // 跳过 「
    let 标识符 = '';
    
    while (this.当前字符 && this.当前字符 !== '」') {
      标识符 += this.当前字符;
      this.下一个字符();
    }
    
    if (this.当前字符 !== '」') {
      throw new Error('标识符未正确关闭，缺少」');
    }
    
    this.下一个字符(); // 跳过 」
    return 标识符;
  }

  /**
   * 读取字符串
   */
  读取字符串() {
    if (this.当前字符 !== '『') {
      throw new Error(`期望字符串以『开始，但得到：${this.当前字符}`);
    }
    
    this.下一个字符(); // 跳过 『
    let 字符串 = '';
    
    while (this.当前字符 && this.当前字符 !== '』') {
      if (this.当前字符 === '\\') {
        // 处理转义字符
        this.下一个字符();
        if (this.当前字符) {
          字符串 += '\\' + this.当前字符;
          this.下一个字符();
        }
      } else {
        字符串 += this.当前字符;
        this.下一个字符();
      }
    }
    
    if (this.当前字符 !== '』') {
      throw new Error('字符串未正确关闭，缺少』');
    }
    
    this.下一个字符(); // 跳过 』
    return `"${字符串}"`; // 转换为JavaScript字符串
  }

  /**
   * 读取数字
   */
  读取数字() {
    let 数字 = '';
    
    while (this.当前字符 && /[0-9.]/.test(this.当前字符)) {
      数字 += this.当前字符;
      this.下一个字符();
    }
    
    return 数字;
  }

  /**
   * 匹配关键字
   */
  匹配关键字(关键字) {
    const 保存位置 = this.位置;
    
    for (let i = 0; i < 关键字.length; i++) {
      if (this.当前字符 !== 关键字[i]) {
        // 恢复位置
        this.位置 = 保存位置;
        this.当前字符 = this.源代码[this.位置];
        return false;
      }
      this.下一个字符();
    }
    
    return true;
  }

  // ===== 语法分析器 =====

  /**
   * 获取当前行号和列号
   */
  获取位置信息() {
    let 行号 = 1;
    let 列号 = 1;
    
    for (let i = 0; i < this.位置; i++) {
      if (this.源代码[i] === '\n') {
        行号++;
        列号 = 1;
      } else {
        列号++;
      }
    }
    
    return { 行号, 列号 };
  }

  /**
   * 编译主入口
   */
  编译() {
    try {
      while (this.当前字符) {
        this.跳过空白和注释();
        if (!this.当前字符) break;
        
        this.语句();
        this.跳过空白和注释();
      }
      
      // 自动导出所有顶层定义
      if (this.顶层定义.length > 0) {
        this.输出 += '\n// 自动导出\n';
        this.输出 += 'if (typeof module !== "undefined" && module.exports) {\n';
        this.输出 += '  module.exports = {\n';
        this.输出 += '    ' + this.顶层定义.join(', ') + '\n';
        this.输出 += '  };\n';
        this.输出 += '}\n';
      }
      
      return this.输出;
    } catch (错误) {
      const { 行号, 列号 } = this.获取位置信息();
      throw new Error(`编译错误 (行 ${行号}:列 ${列号}): ${错误.message}`);
    }
  }

  /**
   * 解析语句
   */
  语句() {
    this.跳过空白和注释();
    
    if (this.匹配关键字('让')) {
      this.变量声明();
    } else if (this.匹配关键字('函数')) {
      this.函数定义();
    } else {
      // 表达式语句
      const 表达式 = this.表达式();
      this.输出 += 表达式 + ';\n';
    }
  }

  /**
   * 解析变量声明
   */
  变量声明() {
    this.跳过空白和注释();
    const 变量名 = this.读取标识符();
    
    this.跳过空白和注释();
    if (!this.匹配关键字('为')) {
      throw new Error('期望"为"在变量声明中');
    }
    
    this.跳过空白和注释();
    
    // 检查是否是模块导入
    if (this.匹配关键字('模块')) {
      this.跳过空白和注释();
      let 模块路径 = this.读取字符串();
      // 如果是 .jy 文件，改为 .js
      模块路径 = 模块路径.replace(/\.jy["']$/, '.js"');
      this.输出 += `const ${变量名} = require(${模块路径});\n`;
    } else {
      const 值 = this.表达式();
      this.输出 += `let ${变量名} = ${值};\n`;
      // 如果在顶层（缩进级别为0），记录变量名
      if (this.缩进级别 === 0) {
        this.顶层定义.push(变量名);
      }
    }
  }

  /**
   * 解析函数定义
   */
  函数定义() {
    this.跳过空白和注释();
    const 函数名 = this.读取标识符();
    
    this.跳过空白和注释();
    if (this.当前字符 !== '（') {
      throw new Error('期望（在函数定义中');
    }
    this.下一个字符(); // 跳过 （
    
    // 解析参数列表
    const 参数列表 = [];
    this.跳过空白和注释();
    
    while (this.当前字符 && this.当前字符 !== '）') {
      参数列表.push(this.读取标识符());
      this.跳过空白和注释();
      
      if (this.当前字符 === '，') {
        this.下一个字符(); // 跳过 ，
        this.跳过空白和注释();
      }
    }
    
    if (this.当前字符 !== '）') {
      throw new Error('期望）结束参数列表');
    }
    this.下一个字符(); // 跳过 ）
    
    this.跳过空白和注释();
    if (!this.匹配关键字('然后')) {
      throw new Error('期望"然后"在函数定义中');
    }
    
    this.跳过空白和注释();
    if (this.当前字符 !== '（') {
      throw new Error('期望（开始函数体');
    }
    this.下一个字符(); // 跳过 （
    
    // 编译函数体
    this.输出 += `function ${函数名}(${参数列表.join(', ')}) {\n`;
    
    // 如果在顶层，记录函数名
    if (this.缩进级别 === 0) {
      this.顶层定义.push(函数名);
    }
    
    this.缩进级别++;
    
    // 解析函数体内的语句
    this.跳过空白和注释();
    let 最后表达式 = null;
    
    while (this.当前字符 && this.当前字符 !== '）') {
      this.跳过空白和注释();
      if (this.当前字符 === '）') break;
      
      // 检查是否是语句还是表达式
      const 保存位置 = this.位置;
      const 保存输出 = this.输出;
      
      try {
        if (this.匹配关键字('让') || this.匹配关键字('函数')) {
          // 是语句
          this.位置 = 保存位置;
          this.当前字符 = this.源代码[this.位置];
          this.语句();
          最后表达式 = null;
        } else {
          // 是表达式
          this.位置 = 保存位置;
          this.当前字符 = this.源代码[this.位置];
          this.输出 = 保存输出;
          最后表达式 = this.表达式();
          
          // 查看是否还有更多内容
          this.跳过空白和注释();
          if (this.当前字符 && this.当前字符 !== '）') {
            // 不是最后一个表达式，作为语句输出
            this.输出 += this.缩进() + 最后表达式 + ';\n';
            最后表达式 = null;
          }
        }
      } catch (e) {
        this.位置 = 保存位置;
        this.当前字符 = this.源代码[this.位置];
        this.输出 = 保存输出;
        throw e;
      }
    }
    
    // 隐式返回最后一个表达式
    if (最后表达式) {
      this.输出 += this.缩进() + `return ${最后表达式};\n`;
    }
    
    this.缩进级别--;
    this.输出 += '}\n';
    
    if (this.当前字符 !== '）') {
      throw new Error('期望）结束函数体');
    }
    this.下一个字符(); // 跳过 ）
  }

  /**
   * 解析表达式
   */
  表达式() {
    this.跳过空白和注释();
    
    // 基础表达式
    let 表达式 = this.主表达式();
    
    // 处理属性访问和函数调用
    while (true) {
      this.跳过空白和注释();
      
      if (this.当前字符 === '之') {
        // 属性访问
        this.下一个字符(); // 跳过 之
        this.跳过空白和注释();
        const 属性 = this.读取标识符();
        表达式 = `${表达式}.${属性}`;
      } else if (this.当前字符 === '【') {
        // 数组/对象索引访问
        this.下一个字符(); // 跳过 【
        this.跳过空白和注释();
        const 索引 = this.表达式();
        this.跳过空白和注释();
        if (this.当前字符 !== '】') {
          throw new Error('期望】结束索引');
        }
        this.下一个字符(); // 跳过 】
        表达式 = `${表达式}[${索引}]`;
      } else if (this.当前字符 === '（') {
        // 函数调用
        this.下一个字符(); // 跳过 （
        const 参数 = [];
        
        this.跳过空白和注释();
        while (this.当前字符 && this.当前字符 !== '）') {
          参数.push(this.表达式());
          this.跳过空白和注释();
          
          if (this.当前字符 === '，') {
            this.下一个字符(); // 跳过 ，
            this.跳过空白和注释();
          }
        }
        
        if (this.当前字符 !== '）') {
          throw new Error('期望）结束函数调用');
        }
        this.下一个字符(); // 跳过 ）
        表达式 = `${表达式}(${参数.join(', ')})`;
      } else {
        break;
      }
    }
    
    // 处理赋值
    this.跳过空白和注释();
    if (this.当前字符 === '=') {
      this.下一个字符(); // 跳过 =
      this.跳过空白和注释();
      const 右值 = this.表达式();
      表达式 = `${表达式} = ${右值}`;
    }
    
    return 表达式;
  }

  /**
   * 解析主表达式
   */
  主表达式() {
    this.跳过空白和注释();
    
    
    // 字符串
    if (this.当前字符 === '『') {
      return this.读取字符串();
    }
    
    // 数字
    if (/[0-9]/.test(this.当前字符)) {
      return this.读取数字();
    }
    
    // 布尔值和特殊值
    if (this.匹配关键字('真')) {
      return 'true';
    }
    if (this.匹配关键字('假')) {
      return 'false';
    }
    if (this.匹配关键字('空')) {
      return 'null';
    }
    if (this.匹配关键字('未定义')) {
      return 'undefined';
    }
    
    // JS嵌入
    if (this.匹配关键字('JS')) {
      this.跳过空白和注释();
      if (this.当前字符 !== '（') {
        throw new Error('期望（在JS调用中');
      }
      this.下一个字符(); // 跳过 （
      
      const js代码部分 = [];
      let 括号深度 = 1;
      let 当前部分 = '';
      
      while (this.当前字符 && 括号深度 > 0) {
        if (this.当前字符 === '『') {
          // 保存之前的部分
          if (当前部分) {
            js代码部分.push(当前部分);
            当前部分 = '';
          }
          // JS中的字符串部分
          const 字符串 = this.读取字符串();
          js代码部分.push(字符串);
        } else if (this.当前字符 === '「') {
          // 保存之前的部分
          if (当前部分) {
            js代码部分.push(当前部分);
            当前部分 = '';
          }
          // JS中的标识符
          const 标识符 = this.读取标识符();
          js代码部分.push(标识符);
        } else if (this.当前字符 === '（') {
          括号深度++;
          当前部分 += this.当前字符;
          this.下一个字符();
        } else if (this.当前字符 === '）') {
          括号深度--;
          if (括号深度 > 0) {
            当前部分 += this.当前字符;
            this.下一个字符();
          }
        } else {
          当前部分 += this.当前字符;
          this.下一个字符();
        }
      }
      
      // 保存最后的部分
      if (当前部分) {
        js代码部分.push(当前部分);
      }
      
      if (this.当前字符 !== '）') {
        throw new Error('期望）结束JS调用');
      }
      this.下一个字符(); // 跳过 ）
      
      // 将字符串中的内容作为代码，而不是字符串字面量
      const js代码 = js代码部分.map(部分 => {
        // 如果是字符串（被引号包围），去掉引号作为代码
        if (部分.startsWith('"') && 部分.endsWith('"')) {
          return 部分.slice(1, -1);
        }
        return 部分;
      }).join('');
      
      return `(${js代码})`;
    }
    
    // 函数表达式
    if (this.匹配关键字('函数')) {
      return this.函数表达式();
    }
    
    // 数组
    if (this.当前字符 === '【') {
      return this.数组表达式();
    }
    
    // 对象或标识符
    if (this.当前字符 === '「') {
      // 查看是否是对象
      const 保存位置 = this.位置;
      this.下一个字符(); // 跳过 「
      this.跳过空白和注释();
      
      if (this.当前字符 === '「') {
        // 是对象
        this.位置 = 保存位置;
        this.当前字符 = this.源代码[this.位置];
        return this.对象表达式();
      } else {
        // 是标识符
        this.位置 = 保存位置;
        this.当前字符 = this.源代码[this.位置];
        return this.读取标识符();
      }
    }
    
    throw new Error(`未预期的字符：${this.当前字符}`);
  }

  /**
   * 解析函数表达式
   */
  函数表达式() {
    this.跳过空白和注释();
    if (this.当前字符 !== '（') {
      throw new Error('期望（在函数表达式中');
    }
    this.下一个字符(); // 跳过 （
    
    // 解析参数列表
    const 参数列表 = [];
    this.跳过空白和注释();
    
    while (this.当前字符 && this.当前字符 !== '）') {
      参数列表.push(this.读取标识符());
      this.跳过空白和注释();
      
      if (this.当前字符 === '，') {
        this.下一个字符(); // 跳过 ，
        this.跳过空白和注释();
      }
    }
    
    if (this.当前字符 !== '）') {
      throw new Error('期望）结束参数列表');
    }
    this.下一个字符(); // 跳过 ）
    
    this.跳过空白和注释();
    if (!this.匹配关键字('然后')) {
      throw new Error('期望"然后"在函数表达式中');
    }
    
    this.跳过空白和注释();
    if (this.当前字符 !== '（') {
      throw new Error('期望（开始函数体');
    }
    this.下一个字符(); // 跳过 （
    
    // 编译函数体
    let 函数体 = `function(${参数列表.join(', ')}) {\n`;
    this.缩进级别++;
    
    // 解析函数体
    this.跳过空白和注释();
    let 最后表达式 = null;
    
    while (this.当前字符 && this.当前字符 !== '）') {
      this.跳过空白和注释();
      if (this.当前字符 === '）') break;
      
      // 检查是否是语句还是表达式
      const 保存位置 = this.位置;
      const 保存输出长度 = 函数体.length;
      
      try {
        if (this.匹配关键字('让') || this.匹配关键字('函数')) {
          // 是语句
          this.位置 = 保存位置;
          this.当前字符 = this.源代码[this.位置];
          const 原输出 = this.输出;
          this.输出 = '';
          this.语句();
          函数体 += this.缩进() + this.输出;
          this.输出 = 原输出;
          最后表达式 = null;
        } else {
          // 是表达式
          this.位置 = 保存位置;
          this.当前字符 = this.源代码[this.位置];
          最后表达式 = this.表达式();
          
          // 查看是否还有更多内容
          this.跳过空白和注释();
          if (this.当前字符 && this.当前字符 !== '）') {
            // 不是最后一个表达式
            函数体 += this.缩进() + 最后表达式 + ';\n';
            最后表达式 = null;
          }
        }
      } catch (e) {
        this.位置 = 保存位置;
        this.当前字符 = this.源代码[this.位置];
        函数体 = 函数体.substring(0, 保存输出长度);
        throw e;
      }
    }
    
    // 隐式返回最后一个表达式
    if (最后表达式) {
      函数体 += this.缩进() + `return ${最后表达式};\n`;
    }
    
    this.缩进级别--;
    函数体 += '}';
    
    if (this.当前字符 !== '）') {
      throw new Error('期望）结束函数体');
    }
    this.下一个字符(); // 跳过 ）
    
    return 函数体;
  }

  /**
   * 解析数组表达式
   */
  数组表达式() {
    this.下一个字符(); // 跳过 【
    const 元素 = [];
    
    this.跳过空白和注释();
    while (this.当前字符 && this.当前字符 !== '】') {
      元素.push(this.表达式());
      this.跳过空白和注释();
      
      if (this.当前字符 === '，') {
        this.下一个字符(); // 跳过 ，
        this.跳过空白和注释();
      }
    }
    
    if (this.当前字符 !== '】') {
      throw new Error('期望】结束数组');
    }
    this.下一个字符(); // 跳过 】
    
    return `[${元素.join(', ')}]`;
  }

  /**
   * 解析对象表达式
   */
  对象表达式() {
    this.下一个字符(); // 跳过 「
    const 属性 = [];
    
    this.跳过空白和注释();
    while (this.当前字符 && this.当前字符 !== '」') {
      // 读取属性名
      if (this.当前字符 !== '「') {
        throw new Error('期望属性名以「开始');
      }
      const 属性名 = this.读取标识符();
      
      this.跳过空白和注释();
      if (!this.匹配关键字('为')) {
        throw new Error('期望"为"在对象属性中');
      }
      
      this.跳过空白和注释();
      const 属性值 = this.表达式();
      属性.push(`${属性名}: ${属性值}`);
      
      this.跳过空白和注释();
    }
    
    if (this.当前字符 !== '」') {
      throw new Error('期望」结束对象');
    }
    this.下一个字符(); // 跳过 」
    
    return `{${属性.join(', ')}}`;
  }

  /**
   * 匹配运算符
   */
  匹配运算符(运算符) {
    const 保存位置 = this.位置;
    
    for (let i = 0; i < 运算符.length; i++) {
      if (this.当前字符 !== 运算符[i]) {
        this.位置 = 保存位置;
        this.当前字符 = this.源代码[this.位置];
        return false;
      }
      this.下一个字符();
    }
    
    return true;
  }

  /**
   * 生成缩进
   */
  缩进() {
    return '  '.repeat(this.缩进级别);
  }
}

/**
 * 编译甲言代码为JavaScript
 * @param {string} 甲言代码 
 * @returns {string} JavaScript代码
 */
function 编译甲言(甲言代码) {
  const 编译器 = new 甲言编译器(甲言代码);
  return 编译器.编译();
}

// 导出编译器
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { 编译甲言, 甲言编译器 };
}

// 命令行接口
if (typeof require !== 'undefined' && require.main === module) {
  const fs = require('fs');
  const path = require('path');
  
  const 输入文件 = process.argv[2];
  
  if (!输入文件) {
    console.log('用法: node compiler.js <输入文件.jy>');
    process.exit(1);
  }
  
  // 检查文件扩展名
  if (!输入文件.endsWith('.jy')) {
    console.error('错误: 输入文件必须是 .jy 文件');
    process.exit(1);
  }
  
  try {
    const 甲言代码 = fs.readFileSync(输入文件, 'utf8');
    const js代码 = 编译甲言(甲言代码);
    
    // 生成输出文件名 - 同目录同名的 .js 文件
    const 输出文件 = 输入文件.replace(/\.jy$/, '.js');
    
    fs.writeFileSync(输出文件, js代码);
    console.log(`成功编译: ${输入文件} → ${输出文件}`);
  } catch (错误) {
    console.error(`错误: ${错误.message}`);
    process.exit(1);
  }
}