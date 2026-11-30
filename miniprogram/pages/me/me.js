const { request } = require("../../utils/request");

function parseStart(value) {
  const text = String(value || "").replace("T", " ").replace(/-/g, "/");
  const date = new Date(text);
  return isNaN(date.getTime()) ? null : date;
}

function buildStats(list) {
  const now = new Date();
  const source = list || [];
  const minutes = source.reduce((sum, item) => sum + (Number(item.duration_minutes) || 0), 0);
  const month = source.filter((item) => {
    const date = parseStart(item.start_at);
    return date && date.getFullYear() === now.getFullYear() && date.getMonth() === now.getMonth();
  }).length;
  return { sessions: source.length, minutes, month };
}

Page({
  data: {
    person: {},
    initial: "",
    list: [],
    recentList: [],
    stats: { sessions: 0, minutes: 0, month: 0 },
    knowledgeCategories: [
      { code: "knowledge", name: "消防知识" },
    ],
    activeKnowledge: "",
    knowledgeList: [],
  },
  onShow() {
    const app = getApp();
    if (!app.globalData.token) {
      wx.redirectTo({ url: "/pages/index/index" });
      return;
    }
    this.load();
  },
  async load() {
    try {
      const [me, trainings] = await Promise.all([
        request({ url: "/api/mp/me" }),
        request({ url: "/api/mp/trainings" }),
      ]);
      const list = (trainings || []).map((t) => ({
        ...t,
        start_at: (t.start_at || "").replace("T", " ").slice(0, 16),
      }));
      const app = getApp();
      app.globalData.isAdmin = !!me.is_admin;
      this.setData({
        person: me,
        initial: String(me.name || "用").slice(0, 1),
        list,
        recentList: list.slice(0, 3),
        stats: buildStats(list),
      });
      const ok =
        me.name &&
        me.phone &&
        me.district_id &&
        me.organization_id;
      if (!ok) {
        wx.redirectTo({ url: "/pages/bind/bind" });
      } else {
        this.loadKnowledgeCategories();
      }
    } catch (e) {
      wx.showToast({ title: e.message || "加载失败", icon: "none" });
    }
  },
  goAdminEntry() {
    if (this.data.person && this.data.person.is_admin) {
      this.goAdminTraining();
      return;
    }
    this.goAdminBind();
  },
  goAdminBind() {
    wx.navigateTo({ url: "/pages/admin/bind" });
  },
  goAdminTraining() {
    wx.navigateTo({ url: "/pages/admin/index" });
  },
  goAdminStats() {
    wx.navigateTo({ url: "/pages/admin/stats" });
  },
  goAdminOrganizations() {
    wx.navigateTo({ url: "/pages/admin/organizations" });
  },
  goCheckin() {
    wx.navigateTo({ url: "/pages/checkin/checkin" });
  },
  goMyTrainings() {
    wx.navigateTo({ url: "/pages/trainings/trainings" });
  },
  goPrivacy() {
    wx.navigateTo({ url: "/pages/privacy/privacy" });
  },
  async loadKnowledge(category) {
    try {
      const list = await request({ url: `/api/mp/knowledge-articles?category=${category}` });
      this.setData({ activeKnowledge: category, knowledgeList: list || [] });
    } catch (e) {
      this.setData({ activeKnowledge: category, knowledgeList: [] });
    }
  },
  async loadKnowledgeCategories() {
    try {
      const list = await request({ url: "/api/mp/knowledge-categories" });
      const categories = list && list.length ? list : this.data.knowledgeCategories;
      this.setData({ knowledgeCategories: categories });
      this.loadKnowledge(categories[0].code);
    } catch (e) {
      this.loadKnowledge(this.data.knowledgeCategories[0].code);
    }
  },
  onPickKnowledge(e) {
    this.loadKnowledge(e.currentTarget.dataset.category);
  },
  logout() {
    const app = getApp();
    app.setToken("");
    wx.redirectTo({ url: "/pages/index/index" });
  },
});
