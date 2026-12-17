<xsl:stylesheet version="1.0" xmlns:xsl="http://www.w3.org/1999/XSL/Transform" xmlns="http://www.w3.org/1999/xhtml">
  <xsl:include href="/imcufidem/registro/campos.xslt?v=2026121616"/>
  <xsl:output method="xml" omit-xml-declaration="yes"/>
  <xsl:template match="/">
    <article id="contenido"><xsl:apply-templates select="emisores"/></article>
  </xsl:template>
  <xsl:template match="emisores">
    <xsl:variable name="disponibles" select="permitido[string(@rfc) and not(@rfc=../emisor/@rfc)]"/>
    <section id="emisores">
      <header>
        <div><small>IMCUFIDEM / Configuración</small><h1>Razones sociales emisoras</h1></div>
      </header>
      <p class="em-aviso" role="status" id="em-aviso"></p>
      <section class="em-listado">
        <h2>Emisores y solicitudes</h2>
        <xsl:choose>
          <xsl:when test="emisor">
            <div class="grid"><table>
              <thead><tr><th>RFC</th><th>Razón social</th><th>Régimen</th><th>Código postal</th><th>Estado</th><th>Folio</th></tr></thead>
              <tbody><xsl:for-each select="emisor"><xsl:sort select="@nombre"/>
                <tr><td><strong><xsl:value-of select="@rfc"/></strong></td><td><xsl:value-of select="@nombre"/></td>
                  <td><xsl:value-of select="@regimen"/></td><td><xsl:value-of select="@cp"/></td><td><span class="tag"><xsl:choose><xsl:when test="@estado='pendiente_revision'">Pendiente de revisión</xsl:when><xsl:otherwise><xsl:value-of select="@estado"/></xsl:otherwise></xsl:choose></span></td><td><xsl:value-of select="@folio"/></td>
                </tr>
              </xsl:for-each></tbody>
            </table></div>
          </xsl:when>
          <xsl:otherwise><p>Aún no hay emisores ni solicitudes para IMCUFIDEM.</p></xsl:otherwise>
        </xsl:choose>
      </section>
      <section class="em-registro non-printable">
        <h2>Registro de emisor</h2>
        <xsl:choose>
          <xsl:when test="not(formulario)"><p role="alert">No se pudo cargar el formulario de registro.</p></xsl:when>
          <xsl:when test="$disponibles">
            <p>Selecciona el RFC y revisa los datos de la constancia fiscal. Autofactura revisará la solicitud antes de vincular el emisor a IMCUFIDEM.</p>
            <xsl:apply-templates select="formulario" mode="registro-emisor">
              <xsl:with-param name="disponibles" select="$disponibles"/>
            </xsl:apply-templates>
          </xsl:when>
          <xsl:otherwise>
            <p>Adjunta la constancia de situación fiscal o la cédula de identificación fiscal. Completa los datos para que Autofactura revise el RFC antes de vincularlo a IMCUFIDEM.</p>
            <xsl:apply-templates select="formulario" mode="registro-emisor">
              <xsl:with-param name="captura" select="true()"/>
            </xsl:apply-templates>
          </xsl:otherwise>
        </xsl:choose>
      </section>
    </section>
  </xsl:template>
</xsl:stylesheet>