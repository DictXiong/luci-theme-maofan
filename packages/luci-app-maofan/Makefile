include $(TOPDIR)/rules.mk
PKG_NAME:=luci-app-maofan
PKG_VERSION:=1.3.0
PKG_RELEASE:=12
PKG_LICENSE:=Apache-2.0
PKG_BUILD_DEPENDS:=luci-base/host
PKGARCH:=all
include $(INCLUDE_DIR)/package.mk

define Package/luci-app-maofan
  SECTION:=luci
  CATEGORY:=LuCI
  TITLE:=Maofan app
  DEPENDS:=+luci-base +maofan-data
endef

define Build/Compile
	$(STAGING_DIR_HOSTPKG)/bin/po2lmo ./po/zh_Hans/maofan.po $(PKG_BUILD_DIR)/maofan.zh-cn.lmo
endef

define Package/luci-app-maofan/install
	$(CP) ./root/. $(1)/
	$(INSTALL_DIR) $(1)/usr/lib/lua/luci/i18n
	$(INSTALL_DATA) $(PKG_BUILD_DIR)/maofan.zh-cn.lmo $(1)/usr/lib/lua/luci/i18n/
	$(INSTALL_DIR) $(1)/www
	$(CP) ./htdocs/. $(1)/www/
endef

define Package/luci-app-maofan/postinst
#!/bin/sh
[ -n "$$IPKG_INSTROOT" ] && exit 0
rm -f /tmp/luci-indexcache.*
/etc/init.d/rpcd reload >/dev/null 2>&1 || true
exit 0
endef

$(eval $(call BuildPackage,luci-app-maofan))
