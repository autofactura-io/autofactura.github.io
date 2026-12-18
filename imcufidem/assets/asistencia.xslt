<xsl:stylesheet version="1.0" xmlns:authorization="https://autofactura.io/authorization" exclude-result-prefixes="authorization" xmlns:xsl="http://www.w3.org/1999/XSL/Transform" xmlns="http://www.w3.org/1999/xhtml">
<xsl:output method="xml" omit-xml-declaration="yes"/>
<xsl:template match="/">
  <article id="contenido"><section id="asistencia">
    <header><div><small>IMCUFIDEM / Recursos humanos</small><h1>Control de asistencia</h1></div>
      <button type="button" class="primary" data-as="alta"><xsl:value-of select="asistencia/@alta"/></button>
    </header>
    <nav aria-label="Configuración de asistencia">
      <xsl:for-each select="asistencia/pestana"><button type="button" data-as-vista="{@tipo}" data-store="{@store}">
        <xsl:if test="@tipo=../@vista"><xsl:attribute name="aria-current">page</xsl:attribute></xsl:if>
        <xsl:value-of select="@nombre"/>
      </button></xsl:for-each>
    <button type="button" data-vista="jornadas">Jornadas e incidencias</button></nav>
    <p><xsl:value-of select="asistencia/@ayuda"/></p>
    <div role="status"><xsl:value-of select="asistencia/@aviso"/></div>
    <xsl:choose><xsl:when test="asistencia/fila">
      <div class="grid"><table><thead><tr><th><xsl:value-of select="asistencia/@titulo"/></th><th>Configuración</th><th>Estado</th><th>Acciones</th></tr></thead>
        <tbody><xsl:for-each select="asistencia/fila"><xsl:sort select="@activo" order="descending"/><xsl:sort select="@nombre"/>
          <tr><td><strong><xsl:value-of select="@nombre"/></strong><small><xsl:value-of select="@sub"/></small></td>
          <td><xsl:value-of select="@detalle"/></td>
          <td><span class="tag"><xsl:choose><xsl:when test="@activo=1">Activo</xsl:when><xsl:otherwise>Inactivo</xsl:otherwise></xsl:choose></span></td>
          <td><div class="as-actions"><button type="button" data-as="editar" data-registro="{@ref}"><xsl:choose><xsl:when test="@activo=1">Editar</xsl:when><xsl:otherwise>Ver</xsl:otherwise></xsl:choose></button>
            <xsl:variable name="place" select="../lugar[../@vista='lugar' and @id=current()/@ref]"/>
            <xsl:choose>
              <xsl:when test="$place[@activo='1' and @authorization:desactivar='1']">
                <button type="button" data-as="baja" data-registro="{@ref}" aria-label="Desactivar lugar {@nombre}">Desactivar</button>
              </xsl:when>
              <xsl:when test="$place[@activo='0' and @authorization:reactivar='1']">
                <button type="button" data-as="reactivar" data-registro="{@ref}" aria-label="Reactivar lugar {@nombre}">Reactivar</button>
              </xsl:when>
            </xsl:choose>
            <xsl:if test="$place/@authorization:borrar='1'">
              <button type="button" data-as="eliminar" data-registro="{@ref}" aria-label="Eliminar lugar {@nombre}">Eliminar</button>
            </xsl:if>
          </div></td></tr>
        </xsl:for-each></tbody></table></div>
    </xsl:when><xsl:otherwise><p class="as-empty">Todavía no hay registros. Selecciona «<xsl:value-of select="asistencia/@alta"/>» para comenzar.</p></xsl:otherwise></xsl:choose>
  </section></article>
</xsl:template></xsl:stylesheet>