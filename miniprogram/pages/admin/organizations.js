const { request } = require("../../utils/request");

const FALLBACK_ORG_TYPES = [{ code: "other_department", name: "其他部门" }];

Page({
  data: {
    adminInfo: null,
    districtList: [],
    districtNames: [],
    districtIndex: -1,
    districtId: null,
    districtOrgs: [],
    orgTypeList: [],
    orgTypeNames: [],
    orgTypeIndex: 0,
    orgTypeLabels: {},
    name: "",
    lastAddedId: 0,
    submitting: false,
  },

  onLoad() {
    this.init();
  },

  async init() {
    const app = getApp();
    if (!app.globalData.token) {
      wx.redirectTo({ url: "/pages/index/index" });
      return;
    }
    try {
      const adminInfo = await request({ url: "/api/mp/admin/me" });
      this.setData({ adminInfo });
    } catch (e) {
      wx.showModal({
        title: "需要绑定",
        content: "请先在「管理员绑定」页输入网站生成的绑定码",
        showCancel: false,
        success: () => wx.redirectTo({ url: "/pages/admin/bind" }),
      });
      return;
    }
    await Promise.all([this.loadDistricts(), this.loadOrgTypes()]);
  },

  async loadDistricts() {
    try {
      const list = await request({ url: "/api/mp/admin/organization-districts" });
      const rows = list || [];
      this.setData({
        districtList: rows,
        districtNames: rows.map((d) => d.name),
        districtIndex: rows.length ? 0 : -1,
        districtId: rows.length ? rows[0].id : null,
      });
      await this.loadDistrictOrgs(rows.length ? rows[0].id : null);
    } catch (e) {
      wx.showToast({ title: e.message || "加载区县失败", icon: "none" });
    }
  },

  async loadOrgTypes() {
    try {
      const list = await request({ url: "/api/mp/org-types" });
      const rows = list && list.length ? list : FALLBACK_ORG_TYPES;
      const labels = {};
      rows.forEach((item) => {
        if (item.code) labels[item.code] = item.name;
      });
      const index = rows.findIndex((item) => item.code === "other_department");
      this.setData({
        orgTypeList: rows,
        orgTypeNames: rows.map((item) => item.name),
        orgTypeIndex: index >= 0 ? index : 0,
        orgTypeLabels: labels,
      });
    } catch (e) {
      const labels = {};
      FALLBACK_ORG_TYPES.forEach((item) => {
        labels[item.code] = item.name;
      });
      this.setData({
        orgTypeList: FALLBACK_ORG_TYPES,
        orgTypeNames: FALLBACK_ORG_TYPES.map((item) => item.name),
        orgTypeIndex: 0,
        orgTypeLabels: labels,
      });
    }
  },

  async loadDistrictOrgs(districtId) {
    if (!districtId) {
      this.setData({ districtOrgs: [] });
      return;
    }
    try {
      const list = await request({ url: `/api/mp/admin/organizations?district_id=${districtId}` });
      // 区县切换后旧请求仍可能返回，忽略与当前区县不一致的结果。
      if (Number(this.data.districtId) !== Number(districtId)) return;
      this.setData({ districtOrgs: list || [] });
    } catch (e) {
      this.setData({ districtOrgs: [] });
    }
  },

  onDistrictChange(e) {
    const idx = Number(e.detail.value);
    const district = this.data.districtList[idx];
    this.setData({
      districtIndex: idx,
      districtId: district ? district.id : null,
      districtOrgs: [],
      lastAddedId: 0,
    });
    this.loadDistrictOrgs(district ? district.id : null);
  },

  onOrgTypeChange(e) {
    this.setData({ orgTypeIndex: Number(e.detail.value) });
  },

  onName(e) {
    this.setData({ name: e.detail.value });
  },

  async onSubmit() {
    const { districtId, name, orgTypeList, orgTypeIndex } = this.data;
    if (!districtId) {
      wx.showToast({ title: "请先选择区县", icon: "none" });
      return;
    }
    const cleanName = String(name || "").trim();
    if (cleanName.length < 2) {
      wx.showToast({ title: "请输入完整的单位名称", icon: "none" });
      return;
    }
    const orgType = orgTypeList[orgTypeIndex];
    this.setData({ submitting: true });
    try {
      const created = await request({
        url: "/api/mp/admin/organizations",
        method: "POST",
        data: {
          district_id: districtId,
          name: cleanName,
          org_type: orgType ? orgType.code : "other_department",
        },
      });
      wx.showToast({ title: "已添加", icon: "success" });
      this.setData({ name: "", lastAddedId: created && created.id ? created.id : 0 });
      await this.loadDistrictOrgs(districtId);
    } catch (e) {
      wx.showToast({ title: e.message || "添加失败", icon: "none" });
    } finally {
      this.setData({ submitting: false });
    }
  },
});
