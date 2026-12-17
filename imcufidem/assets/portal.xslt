<xsl:stylesheet version="1.0" xmlns:xsl="http://www.w3.org/1999/XSL/Transform" xmlns="http://www.w3.org/1999/xhtml" xmlns:shell="http://panax.io/shell">
<xsl:import href="/imcufidem/autofactura-shell.xslt"/>
<xsl:output method="xml" omit-xml-declaration="yes"/>
<xsl:param name="shell:controls" select="true()"/>
<xsl:param name="shell:settings" select="false()"/>
<xsl:template match="portal" mode="shell:page-controls">
  <div id="page_controls" class="w-100" xo-source="active" xo-stylesheet="/imcufidem/assets/page_controls.xslt"/>
</xsl:template>

<xsl:template match="portal" mode="shell:nav-title"><header><h1>Nómina · IMCUFIDEM</h1></header></xsl:template>
<xsl:template match="portal" mode="shell:page-menu" priority="20"/>
<xsl:template match="portal" mode="shell:menu"><span id="nomina-menu" xo-static="self::*"/></xsl:template>
<xsl:template match="portal" mode="shell:sitemap" priority="20"><aside class="sidebar" id="sitemap" xo-static="self::*"/></xsl:template>
</xsl:stylesheet>
