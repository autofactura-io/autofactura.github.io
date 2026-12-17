<xsl:stylesheet version="1.0" xmlns:xsl="http://www.w3.org/1999/XSL/Transform" xmlns="http://www.w3.org/1999/xhtml">
  <xsl:output method="xml" omit-xml-declaration="yes"/>
  <xsl:template match="/">
    <section class="guardados">
      <xsl:choose>
        <xsl:when test="registro/@error">
          <p role="status"><xsl:value-of select="registro/@error"/></p>
          <button type="button" data-sincronizar="">Reintentar</button>
        </xsl:when>
        <xsl:when test="registro/solicitud | registro/permitido or registro/@autenticado='1'">
          <div class="encabezado"><h2>Registros guardados</h2><button type="button" data-sincronizar="">Sincronizar</button></div>
          <xsl:if test="not(registro/solicitud | registro/permitido)"><p>Aún no hay registros disponibles.</p></xsl:if>
          <xsl:for-each select="registro/solicitud | registro/permitido">
            <div class="fila">
              <div><strong><xsl:value-of select="@nombre"/></strong>
                <small><xsl:value-of select="@rfc"/><xsl:if test="self::permitido"> · RFC autorizado</xsl:if><xsl:if test="@estado"> · <xsl:value-of select="translate(@estado,'_',' ')"/></xsl:if><xsl:if test="@folio"> · Folio <xsl:value-of select="@folio"/></xsl:if></small>
              </div>
              <button type="button" data-recuperar="{position()}">Usar datos</button>
            </div>
          </xsl:for-each>
        </xsl:when>
      </xsl:choose>
    </section>
  </xsl:template>
</xsl:stylesheet>
