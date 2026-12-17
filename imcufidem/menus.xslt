<xsl:stylesheet version="1.0"
xmlns:xsl="http://www.w3.org/1999/XSL/Transform"
xmlns="http://www.w3.org/1999/xhtml"
xmlns:js="http://panax.io/languages/javascript"
xmlns:session="http://panax.io/session"
xmlns:sitemap="http://panax.io/sitemap"
xmlns:shell="http://panax.io/shell"
xmlns:state="http://panax.io/state"
exclude-result-prefixes="#default session sitemap shell"
>
	<xsl:output method="xml"
	   omit-xml-declaration="yes"
	   indent="yes"/>

	<xsl:template match="text()"/>
	<xsl:param name="session:user_login"/>
	<xsl:param name="session:debug">false</xsl:param>
	<xsl:param name="js:cache_name">xover.session.cache_name.split('_').pop()</xsl:param>
	<xsl:key name="expanded" match="*[@state:expanded='true']" use="true()"/>

	<xsl:template match="/menus">
		<span>
			<style>
				<![CDATA[
#cfdi-refresh, #ventas-refresh { display: none; }
body:has(main[xo-store="#resumen_descarga_cfdi"]) #cfdi-refresh,
#shell:has(#portal-ventas-filters) #ventas-refresh { display: inline-flex; align-items: center; justify-content: center; }
#shell .navbar-nav button[data-shell-fullscreen] {
    align-self: center;
    min-width: 2.5rem;
    min-height: 2.5rem;
    margin: 0;
    padding: .5rem;
    border: 0;
    border-radius: var(--bs-btn-border-radius, .375rem);
    color: inherit;
    background: transparent;
}
#shell .navbar-nav button[data-shell-fullscreen]:is(:hover, :focus-visible) {
    background: rgba(var(--bs-body-color-rgb, 33, 37, 41), .08);
}
.avatar {
    margin-top: -15px;
    margin-bottom: -15px;
    width: 40px;
    height: 40px;
}
			]]>
			</style>
			<ul class="navbar-nav ml-auto">
				<xsl:apply-templates select="*"/>
			</ul>
		</span>
	</xsl:template>

	<xsl:template match="*"/>

	<xsl:template match="search">
		<li class="nav-item dropdown no-arrow d-sm-none">
			<a class="nav-link dropdown-toggle" href="#" id="searchDropdown" role="button" data-bs-toggle="dropdown" aria-label="{@label}" aria-haspopup="true" aria-expanded="false">
				<i class="fas fa-globe"></i>
			</a>

			<!-- Dropdown - Search -->
			<div class="dropdown-menu dropdown-menu-right p-3 shadow animated--grow-in" aria-labelledby="searchDropdown">
				<form class="form-inline mr-auto w-100 navbar-search">
					<div class="input-group">
						<input type="text" class="form-control bg-light border-0 small" placeholder="{@placeholder}" aria-label="{@label}"/>
						<div class="input-group-append">
							<button class="btn btn-primary" type="button" aria-label="{@label}">
								<i class="fas fa-globe"></i>
							</button>
						</div>
					</div>
				</form>
			</div>
		</li>
	</xsl:template>

	<xsl:template match="px-refresh | px-to-excel | px-printer">
		<xsl:element name="{local-name()}" namespace="http://www.w3.org/1999/xhtml">
			<xsl:copy-of select="@*[namespace-uri() = '']"/>
		</xsl:element>
	</xsl:template>

	<xsl:template match="notifications">
		<div class="dropdown">
			<a class="btn dropdown-toggle" href="#" role="button" id="notificationsDropdown" title="{@label}" aria-label="{@label}" data-bs-toggle="dropdown" aria-expanded="false">
				<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" class="bi bi-bell" viewBox="0 0 16 16">
					<path d="M8 16a2 2 0 0 0 2-2H6a2 2 0 0 0 2 2zM8 1.918l-.797.161A4.002 4.002 0 0 0 4 6c0 .628-.134 2.197-.459 3.742-.16.767-.376 1.566-.663 2.258h10.244c-.287-.692-.502-1.49-.663-2.258C12.134 8.197 12 6.628 12 6a4.002 4.002 0 0 0-3.203-3.92L8 1.917zM14.22 12c.223.447.481.801.78 1H1c.299-.199.557-.553.78-1C2.68 10.2 3 6.88 3 6c0-2.42 1.72-4.44 4.005-4.901a1 1 0 1 1 1.99 0A5.002 5.002 0 0 1 13 6c0 .88.32 4.2 1.22 6z"/>
				</svg>
			</a>
			<ul class="dropdown-menu dropdown-menu-end" aria-labelledby="notificationsDropdown">
				<xsl:apply-templates select="*"/>
			</ul>
		</div>
	</xsl:template>

	<xsl:template match="account">
		<div class="dropdown">
			<a class="btn dropdown-toggle" href="#" role="button" id="accountDropdown" title="{@label}" data-bs-toggle="dropdown" aria-expanded="false">
				<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" class="bi bi-person-fill" viewBox="0 0 16 16">
					<path d="M3 14s-1 0-1-1 1-4 6-4 6 3 6 4-1 1-1 1H3zm5-6a3 3 0 1 0 0-6 3 3 0 0 0 0 6z"/>
				</svg>&#160;&#160;<xsl:value-of select="$session:user_login"/>
			</a>
			<ul class="dropdown-menu dropdown-menu-end" aria-labelledby="accountDropdown">
				<xsl:apply-templates select="*"/>
			</ul>
		</div>
	</xsl:template>

	<xsl:template match="menus/divider">
		<div class="topbar-divider d-none d-sm-block"/>
	</xsl:template>

	<xsl:template match="notifications/divider | account/divider">
		<li><hr class="dropdown-divider"/></li>
	</xsl:template>

	<xsl:template match="notifications/item | notifications/show-all">
		<li>
			<a class="dropdown-item">
				<xsl:attribute name="href">
					<xsl:choose>
						<xsl:when test="@href"><xsl:value-of select="@href"/></xsl:when>
						<xsl:otherwise>#</xsl:otherwise>
					</xsl:choose>
				</xsl:attribute>
				<xsl:value-of select="@label | text()[normalize-space()]"/>
			</a>
		</li>
	</xsl:template>

	<xsl:template match="account/profile">
		<li>
			<a href="{@href}">
				<xsl:attribute name="class">dropdown-item<xsl:if test="@disabled='true'"> disabled</xsl:if></xsl:attribute>
				<xsl:if test="@disabled='true'"><xsl:attribute name="aria-disabled">true</xsl:attribute></xsl:if>
				<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" class="bi bi-person-badge-fill" viewBox="0 0 16 16">
					<path d="M2 2a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V2zm4.5 0a.5.5 0 0 0 0 1h3a.5.5 0 0 0 0-1h-3zM8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zm5 2.755C12.146 12.825 10.623 12 8 12s-4.146.826-5 1.755V14a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1v-.245z"/>
				</svg>
				<label><xsl:value-of select="@label"/></label>
			</a>
		</li>
	</xsl:template>

	<xsl:template match="account/logout">
		<li>
			<button type="button" class="dropdown-item" onclick="xo.session.logout()">
				<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" class="bi bi-door-open-fill" viewBox="0 0 16 16">
					<path d="M1.5 15a.5.5 0 0 0 0 1h13a.5.5 0 0 0 0-1H13V2.5A1.5 1.5 0 0 0 11.5 1H11V.5a.5.5 0 0 0-.57-.495l-7 1A.5.5 0 0 0 3 1.5V15H1.5zM11 2h.5a.5.5 0 0 1 .5.5V15h-1V2zm-2.5 8c-.276 0-.5-.448-.5-1s.224-1 .5-1 .5.448.5 1-.224 1-.5 1z"/>
				</svg>
				<label><xsl:value-of select="@label"/></label>
			</button>
		</li>
	</xsl:template>

	<xsl:template match="fullscreen">
		<button type="button" class="btn" data-shell-fullscreen="" title="{@label}" aria-label="{@label}" aria-description="{@description}">
			<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true" focusable="false">
				<path d="M6 1.5H1.5V6 M10 1.5h4.5V6 M1.5 10v4.5H6 M14.5 10v4.5H10"/>
			</svg>
		</button>
	</xsl:template>

</xsl:stylesheet>
