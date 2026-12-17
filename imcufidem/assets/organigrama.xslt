<xsl:stylesheet version="1.0" xmlns:xsl="http://www.w3.org/1999/XSL/Transform" xmlns="http://www.w3.org/1999/xhtml">
<xsl:key name="adscripcion" match="pago" use="normalize-space(@area)"/>
<xsl:template name="organigrama">
<figure id="org-diagram" class="org-panel">
  <div class="org-bar">
    <span><b><xsl:value-of select="count(pago)"/> plazas</b> por adscripción · Vista de la quincena</span>
    <div role="group" aria-label="Escala del organigrama">
      <button type="button" data-zoom="out" aria-label="Alejar">−</button>
      <button type="button" data-zoom="reset" xo-static="self::*" aria-label="Tamaño original">100%</button>
      <button type="button" data-zoom="in" aria-label="Acercar">+</button>
      <button type="button" data-zoom="fit">Ajustar</button>
    </div>
  </div>
  <div class="org-viewport" tabindex="0" aria-label="Organigrama por adscripción" role="region">
    <div class="org-stage"><div class="org-chart">
      <div class="org-title">Instituto Municipal de Cultura Física y Deporte de Metepec</div>
      <div class="org-root">IMCUFIDEM</div>
      <div class="org-branches">
        <xsl:for-each select="pago[generate-id()=generate-id(key('adscripcion',normalize-space(@area))[1])]">
          <xsl:sort select="normalize-space(@area)"/>
          <xsl:variable name="members" select="key('adscripcion',normalize-space(@area))"/>
          <section class="org-branch">
            <h3><xsl:choose><xsl:when test="normalize-space(@area)"><xsl:value-of select="@area"/></xsl:when><xsl:otherwise>Sin adscripción</xsl:otherwise></xsl:choose><span><xsl:value-of select="count($members)"/></span></h3>
            <div class="org-branches">
              <xsl:variable name="rows" select="ceiling(count($members) div ceiling(count($members) div 10))"/>
              <xsl:for-each select="$members[(position()-1) mod $rows=0]">
                <xsl:variable name="offset" select="(position()-1)*$rows"/>
                <div class="org-stack">
                  <xsl:for-each select="$members[position() &gt; $offset and position() &lt;= $offset+$rows]">
                    <div class="org-slot"><button type="button" data-id="{@id}" title="Abrir ficha de plaza"><b><xsl:value-of select="@puesto"/></b><span><xsl:value-of select="@nombre"/></span></button></div>
                  </xsl:for-each>
                </div>
              </xsl:for-each>
            </div>
          </section>
        </xsl:for-each>
      </div>
    </div></div>
  </div>
</figure>
</xsl:template>
</xsl:stylesheet>
