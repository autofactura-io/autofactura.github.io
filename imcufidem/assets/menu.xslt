<xsl:stylesheet version="1.0" xmlns:xsl="http://www.w3.org/1999/XSL/Transform" xmlns="http://www.w3.org/1999/xhtml" xmlns:sitemap="http://panax.io/sitemap">
<xsl:import href="/imcufidem/sitemap.xslt"/>
<xsl:template match="item" mode="sitemap:widget" priority="20"><li class="sidebar-item"><a href="{@store}" class="sidebar-link" data-vista="{@target}"><xsl:value-of select="@title"/></a></li></xsl:template></xsl:stylesheet>

