<xsl:stylesheet version="1.0" xmlns:xsl="http://www.w3.org/1999/XSL/Transform" xmlns="http://www.w3.org/1999/xhtml">
<xsl:include href="/imcufidem/assets/fump.xslt"/>
<xsl:output method="xml" omit-xml-declaration="yes"/>
<xsl:variable name="vista" select="/personal/@vista"/>
<xsl:template match="/">
  <article id="contenido"><xsl:apply-templates select="personal" mode="directorio"/></article>
</xsl:template>
<xsl:template match="personal" mode="directorio">
  <xsl:variable name="personas" select="$vista='colaboradores'"/>
  <xsl:variable name="catalogos" select="$vista='catalogos'"/>
  <xsl:variable name="c" select="controles"/>
  <xsl:variable name="inicio" select="($c/@pagina - 1) * $c/@tamano"/>
  <xsl:variable name="filas" select="colaborador[$personas] | puesto[$vista='puestos'] | departamento[$vista='departamentos'] | opcion[$catalogos and @campo=$c/@catalogo]"/>
  <section id="directorio">
    <header><div><small>IMCUFIDEM / Recursos humanos</small>
      <h1><xsl:choose><xsl:when test="$personas">Colaboradores</xsl:when><xsl:when test="$vista='puestos'">Puestos</xsl:when><xsl:when test="$catalogos">Catálogos de personal</xsl:when><xsl:otherwise>Departamentos</xsl:otherwise></xsl:choose></h1>
    </div><xsl:if test="$personas"><button type="button" class="primary non-printable" data-quincena="nueva" data-tutorial="generar-nomina">Generar nómina</button></xsl:if></header>
    <div class="tools non-printable">
      <xsl:if test="$catalogos"><select id="rh-catalogo" aria-label="Catálogo">
        <xsl:for-each select="$c/catalogo"><option value="{@campo}"><xsl:if test="@campo=$c/@catalogo"><xsl:attribute name="selected">selected</xsl:attribute></xsl:if><xsl:value-of select="@nombre"/></option></xsl:for-each>
      </select></xsl:if>
      <input id="rh-buscar" value="{$c/@busqueda}" type="search" aria-label="Buscar en el directorio" placeholder="Buscar por nombre o número"/>
      <xsl:if test="$personas"><select id="rh-depto" aria-label="Filtrar por departamento"><option value="">Todos los departamentos</option><xsl:for-each select="departamento"><xsl:sort select="@nombre"/><option value="{@id}"><xsl:if test="@id=$c/@departamento"><xsl:attribute name="selected">selected</xsl:attribute></xsl:if><xsl:value-of select="@nombre"/></option></xsl:for-each></select></xsl:if>
      <xsl:if test="$c/@editable=1"><select id="rh-estado" aria-label="Filtrar por estado"><option value="">Todos los estados</option><option value="1"><xsl:if test="$c/@estado='1'"><xsl:attribute name="selected">selected</xsl:attribute></xsl:if>Activos</option><option value="0"><xsl:if test="$c/@estado='0'"><xsl:attribute name="selected">selected</xsl:attribute></xsl:if>Bajas</option></select></xsl:if>
    </div>
    <div class="rh-info"><b id="rh-total" aria-live="polite"><xsl:value-of select="concat($c/@resultados,' de ',$c/@total,' registros')"/></b><span id="rh-mensaje" role="status"><xsl:value-of select="$c/@mensaje"/></span></div>
    <xsl:if test="$personas and prueba[@id and @version]">
      <div class="rh-private non-printable">
        <div><small>Expediente privado · Fuera de nómina</small><strong><xsl:value-of select="prueba/@nombre"/></strong>
          <span class="tag"><xsl:choose><xsl:when test="prueba/@activo='1'">Activo</xsl:when><xsl:otherwise>Baja</xsl:otherwise></xsl:choose></span>
        </div>
        <button type="button" data-rh="prueba">Mi ficha de prueba</button>
      </div>
    </xsl:if>
    <div class="grid">
      <table><thead><tr><th>N.º</th><th><xsl:choose><xsl:when test="$personas">Colaborador</xsl:when><xsl:otherwise>Nombre</xsl:otherwise></xsl:choose></th>
      <xsl:if test="$personas"><th>Puesto</th><th>Departamento</th><th>Jefe inmediato</th></xsl:if>
      <xsl:if test="not($personas or $catalogos)"><th>Colaboradores activos</th></xsl:if>
      <th>Estado</th><th class="non-printable">Acciones</th></tr></thead>
      <tbody><xsl:for-each select="$filas[@visible=1]"><xsl:sort select="@ApellidoPaterno"/><xsl:sort select="@nombre"/>
        <xsl:if test="position() &gt; $inicio and position() &lt;= $inicio + $c/@tamano">
        <xsl:variable name="id" select="@id"/>
        <xsl:variable name="baja" select="@vigente='0'"/>
        <tr data-registro="{@id}" data-campo="{@campo}" data-depto="{@Departamento}" data-activo="{number(not($baja))}">
          <td><xsl:value-of select="@id"/></td><td><strong><xsl:choose><xsl:when test="$personas"><xsl:value-of select="normalize-space(concat(@Nombre,' ',@ApellidoPaterno,' ',@ApellidoMaterno))"/></xsl:when><xsl:otherwise><xsl:value-of select="@nombre"/></xsl:otherwise></xsl:choose></strong></td>
          <xsl:if test="$personas"><td><xsl:choose><xsl:when test="../puesto[@id=current()/@Cargo]"><xsl:value-of select="../puesto[@id=current()/@Cargo]/@nombre"/></xsl:when><xsl:otherwise>Sin asignar</xsl:otherwise></xsl:choose></td><td><xsl:value-of select="../departamento[@id=current()/@Departamento]/@nombre"/></td>
          <td><xsl:variable name="jefe" select="../colaborador[@id=current()/@JefeInmediato]"/>
            <xsl:choose>
              <xsl:when test="@SinJefe='1'">Titular · Sin jefe</xsl:when>
              <xsl:when test="$jefe"><xsl:value-of select="normalize-space(concat($jefe/@Nombre,' ',$jefe/@ApellidoPaterno,' ',$jefe/@ApellidoMaterno))"/></xsl:when>
              <xsl:otherwise><small>Sin registrar</small></xsl:otherwise>
            </xsl:choose>
          </td></xsl:if>
          <xsl:if test="not($personas or $catalogos)"><td class="rh-count"><xsl:value-of select="count(../colaborador[not(string(@FechaSalida)) and not(@activo='0') and (($vista='puestos' and @Cargo=$id) or ($vista='departamentos' and @Departamento=$id))])"/></td></xsl:if>
          <td><span class="tag"><xsl:choose><xsl:when test="$baja">Baja</xsl:when><xsl:otherwise>Activo</xsl:otherwise></xsl:choose></span><xsl:if test="@FechaSalida"><small><xsl:value-of select="@FechaSalida"/></small></xsl:if></td>
          <td class="non-printable"><div class="rh-actions">
            <button type="button" data-rh="editar"><xsl:choose><xsl:when test="$baja or $c/@editable=0">Ver</xsl:when><xsl:otherwise>Editar</xsl:otherwise></xsl:choose></button>

          </div></td>
        </tr>
        </xsl:if>
      </xsl:for-each></tbody></table>
      <xsl:if test="$c/@resultados=0"><p id="rh-vacio">No hay registros para mostrar.</p></xsl:if>
    </div>
    <xsl:if test="$personas"><div hidden="hidden" id="rh-fump-base"><xsl:call-template name="fump"><xsl:with-param name="clase" select="'rh-base'"/><xsl:with-param name="tabla" select="'rh-base-table'"/></xsl:call-template></div></xsl:if>
  </section>
</xsl:template>
</xsl:stylesheet>
