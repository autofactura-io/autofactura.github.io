<xsl:stylesheet version="1.0" xmlns:xsl="http://www.w3.org/1999/XSL/Transform" xmlns="http://www.w3.org/1999/xhtml">
<xsl:import href="/imcufidem/menus.xslt?v=20261215_menu"/>
<xsl:template match="px-tutorial"><px-tutorial><xsl:copy-of select="@*"/></px-tutorial></xsl:template>
<xsl:template match="account/logout">
  <li><button type="button" id="salir" class="dropdown-item">
    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" aria-hidden="true"><path d="M7 1H2v14h5M5 8h10m-4-4 4 4-4 4"/></svg>
    <xsl:text> </xsl:text><xsl:value-of select="@label"/>
  </button></li>
</xsl:template>
<xsl:template match="notifications/resumen"><li class="dropdown-item-text" id="avisos-nomina"/></xsl:template>
</xsl:stylesheet>
