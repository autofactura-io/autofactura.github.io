<xsl:stylesheet version="1.0"
xmlns:xsl="http://www.w3.org/1999/XSL/Transform"
xmlns="http://www.w3.org/1999/xhtml"
xmlns:session="http://panax.io/session"
xmlns:sitemap="http://panax.io/sitemap"
xmlns:shell="http://panax.io/shell"
xmlns:state="http://panax.io/state"
xmlns:xo="http://panax.io/xover"
exclude-result-prefixes="#default session sitemap shell state"
>
	<xsl:import href="/imcufidem/widgets/sitemap.xslt"/>
	<xsl:param name="session:user_login"/>
	<xsl:param name="session:autofactura_access"/>
	<xsl:variable name="historical-sales-only" select="$session:autofactura_access='historica_ventas'"/>
	<xsl:key name="sitemap-item" match="item" use="'#any'"/>
	<xsl:key name="sitemap-menu-item" match="item[item]" use="@xo:id"/>

	<xsl:template match="item[@modulo='facturacion']" mode="sitemap:widget" priority="10">
		<xsl:if test="not($historical-sales-only) and normalize-space($session:user_login) != '' and translate(normalize-space($session:user_login),'ABCDEFGHIJKLMNOPQRSTUVWXYZ','abcdefghijklmnopqrstuvwxyz') != 'mayorga'">
			<li class="sidebar-item menu">
				<details>
					<summary class="sidebar-link"><xsl:value-of select="@title"/></summary>
					<ul class="sidebar-dropdown list-unstyled mb-0"><xsl:apply-templates select="item" mode="sitemap:widget"/></ul>
				</details>
			</li>
		</xsl:if>
	</xsl:template>

	<xsl:template match="item[@target and not(item)]" mode="sitemap:widget" priority="10">
		<xsl:variable name="isMayorga" select="translate(normalize-space($session:user_login),'ABCDEFGHIJKLMNOPQRSTUVWXYZ','abcdefghijklmnopqrstuvwxyz')='mayorga'"/>
		<xsl:if test="($historical-sales-only and @target='#ventas') or (not($historical-sales-only) and $isMayorga = (@target='#resumen_descarga_cfdi'))">
			<li class="sidebar-item">
				<a class="sidebar-link">
					<xsl:apply-templates select="." mode="sitemap:target-href"/>
					<xsl:value-of select="@title"/>
				</a>
			</li>
		</xsl:if>
	</xsl:template>
</xsl:stylesheet>
