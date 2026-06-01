// 统一配置文件：品牌、价格、颜色、配件、接口、AI提示词都集中在这里
const APP_CONFIG = {
  // 品牌基础信息（后续改这里即可）
  brand: {
    name: "曜行YAOXING",
    slogan: "你的专属双肩包设计师",
    logoText: "YX"
  },

  // 基础包型与价格
  baseBags: [
    { id: "male", name: "男款", basePrice: 299, desc: "线条硬朗，容量更大" },
    { id: "female", name: "女款", basePrice: 289, desc: "轻量时尚，日常百搭" }
  ],

  // 基础颜色（9种）
  colors: [
    { id: "black", name: "黑", hex: "#111111", category: "经典色" },
    { id: "white", name: "白", hex: "#F8FAFC", category: "经典色" },
    { id: "lightGray", name: "浅灰", hex: "#D1D5DB", category: "经典色" },
    { id: "khaki", name: "卡其", hex: "#C7B299", category: "经典色" },
    { id: "navy", name: "藏青", hex: "#1E3A8A", category: "经典色" },
    { id: "milkBlue", name: "奶蓝", hex: "#93C5FD", category: "活泼色" },
    { id: "mintGreen", name: "薄荷绿", hex: "#6EE7B7", category: "活泼色" },
    { id: "sakuraPink", name: "樱花粉", hex: "#F9A8D4", category: "活泼色" },
    { id: "warmOrange", name: "暖橙", hex: "#FB923C", category: "活泼色" }
  ],

  // 配件配置（全部可拆卸）
  accessories: {
    functional: [
      { id: "computerCompartment", name: "电脑隔层", price: 49 },
      { id: "cupPocket", name: "水杯袋", price: 19 },
      { id: "umbrellaPocket", name: "雨伞袋", price: 15 },
      { id: "idCardBag", name: "证件卡包", price: 29 },
      { id: "antiTheftPocket", name: "隐形防盗袋", price: 39 },
      { id: "expandStorage", name: "扩容收纳袋", price: 35 },
      { id: "earphoneBag", name: "耳机收纳包", price: 22 },
      { id: "penBag", name: "笔袋", price: 18 }
    ],
    decorative: [
      { id: "strapPendant", name: "挂绳挂件", price: 16 },
      { id: "badgeBuckle", name: "徽章扣", price: 12 },
      { id: "webbingDecoration", name: "织带装饰", price: 28 },
      { id: "reflectiveStrip", name: "反光条", price: 20 },
      { id: "cartoonPatch", name: "卡通贴布", price: 14 },
      { id: "leatherPendant", name: "皮质挂饰", price: 26 },
      { id: "chainDecoration", name: "链条装饰", price: 24 },
      { id: "printTag", name: "个性印花标", price: 30 }
    ]
  },

  // AI相关费用（示例）
  aiFee: {
    configGenerate: 9.9,
    patternGenerate: 19.9
  },

  // 后端接口配置（后续对接服务器时改这里）
  api: {
    baseUrl: "http://localhost:3000/api",
    endpoints: {
      aiGenerateConfig: "/ai/config/generate",
      aiGeneratePattern: "/ai/pattern/generate",
      saveDesign: "/design/save",
      getDesignList: "/design/list"
    },
    timeout: 15000
  },

  // AI提示词模板（可直接修改）
  aiPrompts: {
    configSystemPrompt:
      "你是专业双肩包定制顾问，请根据用户需求返回包型、颜色、功能配件、装饰配件建议。",
    patternSystemPrompt:
      "你是图案设计助手，请根据用户描述生成适合双肩包印花的高清图案说明。",
    needTags: ["通勤", "出差", "校园", "旅行", "摄影", "潮流"],
    styleTags: ["极简", "机能风", "商务", "甜酷", "街头", "日系"]
  }
};

module.exports = APP_CONFIG;
