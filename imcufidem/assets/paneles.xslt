<xsl:stylesheet version="1.0" xmlns:xsl="http://www.w3.org/1999/XSL/Transform" xmlns="http://www.w3.org/1999/xhtml">
<xsl:template name="paneles">
<div class="nomina-paneles non-printable">
 <div class="dropstart">
  <button type="button" class="lateral" aria-label="Herramientas" title="Herramientas" data-bs-toggle="dropdown" aria-expanded="false"><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="feather feather-settings align-middle">
					<circle cx="12" cy="12" r="3"></circle>
					<path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path>
				</svg></button>
  <div class="dropdown-menu shadow">
   <h2 class="dropdown-header">Herramientas</h2><button type="button" class="dropdown-item" data-tool="exit-fullscreen">Salir de pantalla completa</button>
   <button class="dropdown-item" type="button" data-tool="refresh">Actualizar quincena</button>
   <button class="dropdown-item" type="button" data-tool="print">Imprimir vista</button>
   <xsl:if test="$vista='nomina' or $vista='plazas'"><button class="dropdown-item" type="button" data-tool="compact" aria-pressed="false">Vista compacta</button></xsl:if>
  </div>
 </div>
 <div class="dropstart">
  <button type="button" class="lateral" aria-label="Filtros" title="Filtros" data-bs-toggle="dropdown" data-bs-auto-close="outside" aria-expanded="false">
   <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M2 4h20l-8 9v6l-4 2v-8z"/></svg>
   <span id="filter-count" class="badge rounded-pill text-bg-warning">1</span>
  </button>
  <div class="dropdown-menu p-3 shadow nomina-filtros">
    <h2 class="dropdown-header">Filtros</h2>
    <label>Quincena del reporte<select id="periodo-panel"><xsl:for-each select="periodo"><option value="{@inicio}"><xsl:if test="@inicio=../@periodo"><xsl:attribute name="selected">selected</xsl:attribute></xsl:if><xsl:value-of select="@inicio"/> — <xsl:value-of select="@fin"/></option></xsl:for-each></select></label>
    <xsl:if test="$vista='nomina' or $vista='plazas'">
      <label>Adscripción<select id="area-panel"><option value="">Todas</option><xsl:for-each select="pago[normalize-space(@area) and generate-id()=generate-id(key('adscripcion',normalize-space(@area))[1])]"><xsl:sort select="@area"/><option value="{normalize-space(@area)}"><xsl:value-of select="@area"/></option></xsl:for-each></select></label>
      <xsl:if test="$vista='nomina'"><label>Estado del pago<select id="estado-panel"><option value="">Todos</option><xsl:for-each select="pago[not(@estado=preceding-sibling::pago/@estado)]"><option value="{@estado}"><xsl:value-of select="@estado"/></option></xsl:for-each></select></label></xsl:if>
      <button type="button" class="btn btn-outline-secondary btn-sm" data-tool="clear">Limpiar filtros</button>
    </xsl:if>
    <button type="button" class="btn btn-primary btn-sm" data-tool="close">Listo</button>
  </div>
 </div>
</div>
</xsl:template>
</xsl:stylesheet>
