<xsl:stylesheet version="1.0" xmlns:xsl="http://www.w3.org/1999/XSL/Transform" xmlns="http://www.w3.org/1999/xhtml">
  <xsl:output method="xml" omit-xml-declaration="yes"/>
  <xsl:template match="/">
    <xsl:choose>
      <xsl:when test="personal/controles"><xsl:apply-templates select="personal/controles" mode="page_controls"/></xsl:when>
      <xsl:otherwise><span hidden="hidden"/></xsl:otherwise>
    </xsl:choose>
  </xsl:template>
  <xsl:template match="controles" mode="page_controls">
    <div class="rh-bottom non-printable">
      <nav id="rh-pages" class="pagination" aria-label="Páginas del directorio">
        <button type="button" class="page-link" data-pagina="{@pagina - 1}">
          <xsl:if test="@pagina = 1"><xsl:attribute name="disabled">disabled</xsl:attribute></xsl:if>Anterior</button>
        <xsl:variable name="inicio">
          <xsl:choose>
            <xsl:when test="@paginas &lt;= 9 or @pagina &lt;= 5">1</xsl:when>
            <xsl:when test="@pagina + 4 &gt; @paginas"><xsl:value-of select="@paginas - 8"/></xsl:when>
            <xsl:otherwise><xsl:value-of select="@pagina - 4"/></xsl:otherwise>
          </xsl:choose>
        </xsl:variable>
        <xsl:call-template name="paginas">
          <xsl:with-param name="numero" select="number($inicio)"/>
          <xsl:with-param name="fin" select="$inicio + 8"/>
        </xsl:call-template>
        <button type="button" class="page-link" data-pagina="{@pagina + 1}">
          <xsl:if test="@pagina = @paginas"><xsl:attribute name="disabled">disabled</xsl:attribute></xsl:if>Siguiente</button>
      </nav>
      <xsl:if test="@editable='1'"><button type="button" class="btn btn-success" data-rh="alta">Nuevo registro</button></xsl:if>
    </div>
  </xsl:template>
  <xsl:template name="paginas">
    <xsl:param name="numero"/>
    <xsl:param name="fin"/>
    <xsl:if test="$numero &lt;= @paginas and $numero &lt;= $fin">
      <button type="button" class="page-link" data-pagina="{$numero}">
        <xsl:if test="$numero = @pagina"><xsl:attribute name="aria-current">page</xsl:attribute></xsl:if>
        <xsl:value-of select="$numero"/>
      </button>
      <xsl:call-template name="paginas">
        <xsl:with-param name="numero" select="$numero + 1"/>
        <xsl:with-param name="fin" select="$fin"/>
      </xsl:call-template>
    </xsl:if>
  </xsl:template>
</xsl:stylesheet>