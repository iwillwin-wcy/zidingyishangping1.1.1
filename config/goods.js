/*
 * 注意：此文件为静态兜底数据，仅供后端 API 不可用时使用。
 * 商城主业已对接 GET /api/goods，优先读 DB 商品（id 为数字，价格单位分）。
 * 此处的字符串 ID (bag_001) 和元单位价格仅用于离线降级。
 */
const PLACEHOLDER = "/images/placeholder.png";

const GOODS_LIST = [
  {
    id: "bag_001",
    category: "classic",
    typeLabel: "经典背包",
    name: "曜行 城市极简背包",
    price: 399,
    imageUrl: PLACEHOLDER,
    desc: "经典款成品背包，固定款式与价格，不支持DIY修改。"
  },
  {
    id: "bag_002",
    category: "classic",
    typeLabel: "经典背包",
    name: "曜行 轻旅通勤背包",
    price: 429,
    imageUrl: PLACEHOLDER,
    desc: "高频通勤场景成品包，分区合理，轻量耐用。"
  },
  {
    id: "bag_003",
    category: "classic",
    typeLabel: "经典背包",
    name: "曜行 夜行机能背包",
    price: 459,
    imageUrl: PLACEHOLDER,
    desc: "机能风成品包，固定配置，适合通勤与短途出行。"
  },
  {
    id: "acc_001",
    category: "surrounding",
    typeLabel: "品牌周边",
    name: "曜行 毛绒挂件",
    price: 39,
    imageUrl: PLACEHOLDER,
    desc: "品牌衍生周边，柔软毛绒材质，可挂包使用。"
  },
  {
    id: "acc_002",
    category: "surrounding",
    typeLabel: "品牌周边",
    name: "曜行 帆布袋",
    price: 59,
    imageUrl: PLACEHOLDER,
    desc: "品牌衍生周边，简洁帆布风格，日常轻便携带。"
  },
  {
    id: "acc_003",
    category: "surrounding",
    typeLabel: "品牌周边",
    name: "曜行 铅笔盒",
    price: 29,
    imageUrl: PLACEHOLDER,
    desc: "品牌衍生周边，多用途收纳，固定售价。"
  },
  {
    id: "acc_004",
    category: "surrounding",
    typeLabel: "品牌周边",
    name: "曜行 公仔娃娃",
    price: 89,
    imageUrl: PLACEHOLDER,
    desc: "品牌衍生周边，公仔收藏款，固定售价。"
  },
  {
    id: "acc_005",
    category: "surrounding",
    typeLabel: "品牌周边",
    name: "曜行 徽章",
    price: 19,
    imageUrl: PLACEHOLDER,
    desc: "品牌衍生周边，金属徽章，支持背包装饰。"
  }
];

function toMallCartItem(goods) {
  return {
    id: `mall_cart_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
    source: "mall",
    goodsId: goods.id,
    goodsName: goods.name,
    typeLabel: goods.typeLabel,
    bagTypeName: goods.typeLabel,
    colorName: goods.name,
    accessoryIds: [],
    accessoryCount: 0,
    imageUrl: goods.imageUrl || PLACEHOLDER,
    previewHex: "#E5E7EB",
    aiPattern: null,
    hasAIGeneratedConfig: false,
    totalPrice: goods.price,
    count: 1,
    checked: true,
    createdAt: new Date().toLocaleString()
  };
}

module.exports = {
  GOODS_LIST,
  toMallCartItem,
  PLACEHOLDER
};
