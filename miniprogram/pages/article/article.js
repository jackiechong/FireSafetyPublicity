const { request } = require("../../utils/request");

const CATEGORY_NAMES = {
  knowledge: "消防知识",
  video: "宣传视频",
  system: "制度规范",
  equipment: "器材使用",
  activity: "热门活动",
  notice: "通知公告",
};

function resolveAssetUrl(url) {
  if (!url) return "";
  if (/^https?:\/\//i.test(url)) return url;
  const app = getApp();
  const apiBase = (app.globalData.apiBase || require("../../utils/config").apiBase || "").replace(/\/+$/, "");
  return `${apiBase}${url}`;
}

function normalizeArticle(row = {}) {
  return {
    id: row.id || 0,
    category: row.category || "",
    title: row.title || "栏目内容",
    content: row.content || "",
    image_url: resolveAssetUrl(row.image_url || ""),
    video_url: resolveAssetUrl(row.video_url || ""),
    created_at: row.created_at || "",
  };
}

function readStatusBarHeight() {
  try {
    const info = wx.getWindowInfo ? wx.getWindowInfo() : wx.getSystemInfoSync();
    return (info && info.statusBarHeight) || 20;
  } catch (e) {
    return 20;
  }
}

Page({
  data: {
    statusBarHeight: 20,
    loading: true,
    article: normalizeArticle(),
    categoryName: "",
    metaText: "",
  },

  onLoad(options = {}) {
    this.setData({ statusBarHeight: readStatusBarHeight() });
    const app = getApp();
    const id = Number(decodeURIComponent(options.id || "0")) || 0;
    const category = decodeURIComponent(options.category || "");
    const cached = app.globalData.currentArticle;
    if (cached && Number(cached.id) === id) {
      this.renderArticle(normalizeArticle(cached));
      return;
    }
    this.loadArticle(id, category);
  },

  renderArticle(article) {
    const categoryName = CATEGORY_NAMES[article.category] || "";
    const dateText = article.created_at ? String(article.created_at).slice(0, 10) : "";
    const metaText = ["葫芦岛市消防救援支队", dateText].filter(Boolean).join(" · ");
    this.setData({ article, categoryName, metaText, loading: false });
  },

  async loadArticle(id, category) {
    this.setData({ loading: true });
    try {
      const rows = await request({ url: `/api/mp/knowledge-articles?category=${encodeURIComponent(category)}` });
      const found = (rows || []).find((item) => Number(item.id) === id);
      this.renderArticle(normalizeArticle(found || {}));
    } catch (e) {
      wx.showToast({ title: e.message || "内容加载失败", icon: "none" });
      this.setData({ loading: false });
    }
  },

  goBack() {
    if (getCurrentPages().length > 1) {
      wx.navigateBack();
      return;
    }
    wx.reLaunch({ url: "/pages/index/index" });
  },
});
