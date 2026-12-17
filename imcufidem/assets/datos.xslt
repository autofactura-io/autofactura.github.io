<xsl:stylesheet version="1.0" xmlns:xsl="http://www.w3.org/1999/XSL/Transform" xmlns="http://www.w3.org/1999/xhtml">
<xsl:import href="/imcufidem/assets/recibos.xslt"/>
<xsl:include href="/imcufidem/assets/fump.xslt"/><xsl:output method="xml" omit-xml-declaration="yes"/>
<xsl:include href="/imcufidem/assets/organigrama.xslt"/><xsl:include href="/imcufidem/assets/paneles.xslt"/>
<xsl:variable name="vista" select="/nomina/@vista"/>
<xsl:variable name="pagos" select="/nomina/pago"/>
<xsl:variable name="actual" select="$pagos[@id=/nomina/@seleccion]"/>
<xsl:template match="/">
<article id="contenido">
<xsl:apply-templates select="nomina"/></article>
</xsl:template>
<xsl:template match="nomina">

<header><div><small>IMCUFIDEM / Personal</small><h1><xsl:choose>
<xsl:when test="$vista='plazas'">Plazas ocupadas</xsl:when>
<xsl:when test="$vista='organigrama'">Organigrama</xsl:when>
<xsl:when test="$vista='fump'">Movimientos de personal</xsl:when>
<xsl:when test="$vista='recibos'">Recibos de nómina</xsl:when>
<xsl:otherwise>Consulta de nómina</xsl:otherwise></xsl:choose></h1></div>
<label>Quincena<select id="periodo"><xsl:for-each select="periodo"><option value="{@inicio}"><xsl:if test="@inicio=../@periodo"><xsl:attribute name="selected">selected</xsl:attribute></xsl:if><xsl:value-of select="@inicio"/> — <xsl:value-of select="@fin"/></option></xsl:for-each></select></label><xsl:if test="$vista='nomina'"><button type="button" class="primary non-printable" data-quincena="nueva" data-tutorial="generar-nomina">Generar nómina</button></xsl:if></header><xsl:call-template name="paneles"/>
<xsl:choose><xsl:when test="$vista='organigrama'">
<xsl:call-template name="organigrama"/></xsl:when>
<xsl:when test="$vista='recibos'"><xsl:call-template name="recibos"/></xsl:when>
<xsl:otherwise>
<xsl:if test="$vista='nomina'"><div class="metrics"><div>Pagos<b><xsl:value-of select="count(pago)"/></b></div><div>Neto de la quincena<b>$<xsl:value-of select="format-number(sum(pago/@neto),'#,##0.00')"/></b></div><div>Por revisar<b><xsl:value-of select="count(pago[@estado='Pendiente'])"/></b></div><div>Incluidos<b><xsl:value-of select="count(pago[@estado='Seleccionado'])"/></b></div></div></xsl:if>
<xsl:if test="$vista!='fump'"><div class="tools"><input type="search" id="buscar" placeholder="Nombre, plaza o número" aria-label="Buscar personal"/>
<xsl:if test="$vista='nomina'"><button type="button" data-vista="jornadas" data-jpersona="">Asistencia quincenal</button><button type="button" id="receipt-link" data-vista="recibos" data-group="marked">Ver recibos</button><button data-accion="seleccionar">Incluir revisados</button><button data-accion="retirar">Retirar selección</button><span id="contador" aria-live="polite">0 marcados</span></xsl:if></div></xsl:if>
<xsl:choose><xsl:when test="$vista='fump'">
<div class="tools selector"><label>Plaza y servidor público<select id="plaza"><xsl:for-each select="pago"><option value="{@id}"><xsl:if test="@id=../@seleccion"><xsl:attribute name="selected">selected</xsl:attribute></xsl:if><xsl:value-of select="concat(@puesto,' · ',@nombre,' (',@numero,')')"/></option></xsl:for-each></select></label><button id="imprimir">Imprimir FUMP</button></div>
<xsl:for-each select="$actual"><xsl:call-template name="fump"/></xsl:for-each>
</xsl:when><xsl:otherwise><div class="split"><div class="grid"><table><thead><tr>
<xsl:choose><xsl:when test="$vista='nomina'"><th class="non-printable"><input type="checkbox" id="todos" aria-label="Marcar todos los pagos visibles"/></th><th>Empleado</th><th>Plaza</th><th>Neto</th><th>Estado</th><th>Asistencia</th></xsl:when>
<xsl:otherwise><th>Plaza</th><th>Nivel</th><th>Empleado</th><th>Estatus</th></xsl:otherwise></xsl:choose></tr></thead>
<tbody><xsl:for-each select="pago"><tr data-id="{@id}" data-num="{@numero}" aria-selected="{@id=../@seleccion}">
<xsl:choose><xsl:when test="$vista='nomina'"><td class="non-printable"><input type="checkbox" class="marca" value="{@id}" aria-label="Marcar {@numero}"/></td>
<td><button><xsl:value-of select="@nombre"/></button><small>N.º <xsl:value-of select="@numero"/> · <xsl:value-of select="@area"/></small></td><td><xsl:value-of select="@puesto"/></td><td class="money">$<xsl:value-of select="format-number(@neto,'#,##0.00')"/></td><td><span class="tag" data-estado="{@estado}"><xsl:value-of select="@estado"/></span></td><td><button data-vista="jornadas" data-jpersona="{@numero}" title="Ver jornadas del colaborador">Consultar</button></td></xsl:when>
<xsl:otherwise><td><button><xsl:value-of select="@puesto"/></button></td><td><xsl:value-of select="@nivel"/></td><td><xsl:value-of select="@nombre"/></td><td class="ocupada">Ocupada</td></xsl:otherwise></xsl:choose></tr></xsl:for-each></tbody></table><p id="vacio" hidden="hidden">Sin coincidencias.</p></div>
<xsl:apply-templates select="$actual"/></div></xsl:otherwise></xsl:choose>
</xsl:otherwise></xsl:choose>
</xsl:template>
<xsl:template match="pago"><aside class="ficha"><div class="tools"><button id="cerrar">Cerrar</button><button id="imprimir">Imprimir</button></div>
<xsl:choose><xsl:when test="$vista='nomina'"><h2><xsl:value-of select="@nombre"/></h2>
<p><xsl:value-of select="@puesto"/> · <xsl:value-of select="@dias"/> días</p>
<dl><dt>Percepciones</dt><dd>$<xsl:value-of select="format-number(@percepciones,'#,##0.00')"/></dd><dt>Deducciones</dt><dd>$<xsl:value-of select="format-number(@deducciones,'#,##0.00')"/></dd><dt>Neto</dt><dd>$<xsl:value-of select="format-number(@neto,'#,##0.00')"/></dd></dl>
<button type="button" class="primary" data-vista="recibos" data-id="{@id}">Vista previa del recibo</button>
<form id="revision" method="post"><label>RFC<input name="rfc" value="{@rfc}" required="required" minlength="13" maxlength="13"/></label><label>CURP<input name="curp" value="{@curp}" required="required" minlength="18" maxlength="18"/></label><label>CP fiscal<input name="cp" value="{@cp}" required="required" pattern="[0-9]{{5}}"/></label><label>Fecha de pago<input name="fecha" type="date" value="{@fecha}" required="required"/></label>
<xsl:if test="@estado!='Recibo'"><button class="primary">Confirmar revisión</button><p>Guarda la revisión del pago y retira su selección anterior. No emite recibos.</p></xsl:if></form>
</xsl:when><xsl:otherwise>
<img src="/imcufidem/assets/logo.png" alt="IMCUFIDEM"/>
<h2>Expediente personal digital</h2>
<h3>Datos generales</h3><dl><dt>No. de empleado</dt><dd><xsl:value-of select="@numero"/></dd><dt>Nombre</dt><dd><xsl:value-of select="@nombre"/></dd><dt>RFC</dt><dd><xsl:value-of select="@rfc"/></dd><dt>CURP</dt><dd><xsl:value-of select="@curp"/></dd><dt>Contratación</dt><dd><xsl:value-of select="@alta"/></dd><dt>Escolaridad</dt><dd><xsl:value-of select="@estudios"/></dd></dl>

<h3>Datos de la plaza</h3><dl><dt>Adscripción</dt><dd><xsl:value-of select="@area"/></dd><dt>Cargo</dt><dd><xsl:value-of select="@puesto"/></dd><dt>Nivel / rango</dt><dd><xsl:value-of select="@nivel"/></dd><dt>Tipo de empleado</dt><dd><xsl:value-of select="@tipo"/></dd></dl>
<h3>Contacto</h3><dl><dt>Domicilio</dt><dd><xsl:value-of select="concat(@calle,' ',@exterior,' ',@colonia,' ',@municipio)"/></dd><dt>Correo</dt><dd><xsl:value-of select="@correo"/></dd><dt>Celular</dt><dd><xsl:value-of select="@celular"/></dd></dl>
<h3>Percepciones y deducciones de la quincena</h3><dl><dt>Sueldo base</dt><dd><xsl:apply-templates select="@base" mode="moneda"/></dd><dt>Compensación</dt><dd><xsl:apply-templates select="@compensacion" mode="moneda"/></dd><dt>Gratificación</dt><dd><xsl:apply-templates select="@gratificacion" mode="moneda"/></dd><dt>Percepciones</dt><dd><xsl:apply-templates select="@percepciones" mode="moneda"/></dd><dt>Deducciones</dt><dd><xsl:apply-templates select="@deducciones" mode="moneda"/></dd><dt>Neto</dt><dd><xsl:apply-templates select="@neto" mode="moneda"/></dd></dl>
<xsl:if test="$vista='plazas'"><h3>Salud y afiliación</h3><dl><dt>ISSEMYM</dt><dd><xsl:value-of select="@afiliacion"/></dd><dt>Enfermedad</dt><dd><xsl:choose><xsl:when test="@salud='0'">No</xsl:when><xsl:when test="@salud='1'">Sí</xsl:when></xsl:choose> <xsl:value-of select="@detalle"/></dd></dl></xsl:if>
</xsl:otherwise></xsl:choose></aside></xsl:template>
<xsl:template match="@*" mode="moneda">
  <xsl:if test="number(.) = number(.)">$<xsl:value-of select="format-number(.,'#,##0.00')"/></xsl:if>
</xsl:template>
</xsl:stylesheet>

