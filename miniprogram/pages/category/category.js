const { request } = require("../../utils/request");

function normalizeArticle(row = {}) {
  const content = row.content || "请在网页端知识专栏维护栏目内容。";
  const createdAt = row.created_at || "";
  return {
    id: row.id || 0,
    category: row.category || "",
    title: row.title || "栏目内容",
    content,
    summary: content.replace(/\s+/g, " ").slice(0, 46),
    image_url: resolveAssetUrl(row.image_url || ""),
    video_url: resolveAssetUrl(row.video_url || ""),
    created_at: createdAt,
    date_text: createdAt ? String(createdAt).slice(5, 10) : "",
  };
}

function resolveAssetUrl(url) {
  if (!url) return "";
  if (/^https?:\/\//i.test(url)) return url;
  const app = getApp();
  const apiBase = (app.globalData.apiBase || require("../../utils/config").apiBase || "").replace(/\/+$/, "");
  return `${apiBase}${url}`;
}

const FILTERS = [
  { key: "all", label: "全部" },
  { key: "article", label: "图文" },
  { key: "video", label: "视频" },
];

Page({
  data: {
    code: "",
    name: "栏目内容",
    isVideoCategory: false,
    loading: true,
    allArticles: [],
    articles: [],
    filters: FILTERS,
    filter: "all",
    hasVideo: false,
    latestDate: "",
  },

  onLoad(options = {}) {
    const code = decodeURIComponent(options.code || "");
    const name = decodeURIComponent(options.name || "栏目内容");
    this.setData({ code, name, isVideoCategory: code === "video" });
    wx.setNavigationBarTitle({ title: name });
    this.loadArticles(code);
  },

  async loadArticles(code) {
    if (!code) {
      this.setData({ loading: false, allArticles: [], articles: [] });
      return;
    }
    this.setData({ loading: true });
    try {
      const rows = await request({ url: `/api/mp/knowledge-articles?category=${encodeURIComponent(code)}` });
      const allArticles = (rows || []).map(normalizeArticle);
      const hasVideo = allArticles.some((item) => !!item.video_url);
      this.setData({
        allArticles,
        hasVideo,
        latestDate: allArticles.length ? allArticles[0].date_text : "",
        filter: "all",
      });
      this.applyFilter(this.data.filter);
    } catch (e) {
      wx.showToast({ title: e.message || "内容加载失败", icon: "none" });
      this.setData({ allArticles: [], articles: [] });
    } finally {
      this.setData({ loading: false });
    }
  },

  applyFilter(key) {
    const all = this.data.allArticles;
    let articles = all;
    if (key === "article") articles = all.filter((item) => !item.video_url);
    if (key === "video") articles = all.filter((item) => !!item.video_url);
    this.setData({ filter: key, articles });
  },

  onFilter(e) {
    const key = e.currentTarget.dataset.key || "all";
    if (key === this.data.filter) return;
    this.applyFilter(key);
  },

  openArticle(e) {
    const index = Number(e.currentTarget.dataset.index) || 0;
    const article = this.data.articles[index];
    if (!article) return;
    const app = getApp();
    app.globalData.currentArticle = article;
    const id = encodeURIComponent(article.id || "");
    const category = encodeURIComponent(this.data.code || article.category || "");
    wx.navigateTo({ url: `/pages/article/article?id=${id}&category=${category}` });
  },
});
