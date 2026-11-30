const { request } = require("../../utils/request");

Page({
  data: {
    loading: true,
    list: [],
    totalMinutes: 0,
  },

  onShow() {
    const app = getApp();
    if (!app.globalData.token) {
      wx.redirectTo({ url: "/pages/index/index" });
      return;
    }
    this.load();
  },

  onPullDownRefresh() {
    this.load(true);
  },

  async load(fromPullDown = false) {
    this.setData({ loading: true });
    try {
      const list = await request({ url: "/api/mp/trainings" });
      const normalized = (list || []).map((item) => ({
        ...item,
        start_at: String(item.start_at || "").replace("T", " ").slice(0, 16),
      }));
      this.setData({
        list: normalized,
        totalMinutes: normalized.reduce((sum, item) => sum + (Number(item.duration_minutes) || 0), 0),
      });
    } catch (e) {
      wx.showToast({ title: e.message || "加载失败", icon: "none" });
    } finally {
      this.setData({ loading: false });
      if (fromPullDown) wx.stopPullDownRefresh();
    }
  },
});
