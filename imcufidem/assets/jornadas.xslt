<xsl:stylesheet version="1.0" xmlns:xsl="http://www.w3.org/1999/XSL/Transform" xmlns="http://www.w3.org/1999/xhtml">
<xsl:output method="xml" omit-xml-declaration="yes"/>
<xsl:template match="/">
<article id="contenido"><section id="jornadas">
<header><div><small>IMCUFIDEM / Control de asistencia</small><h1>Jornadas e incidencias</h1></div>
<div class="jt"><button data-j="csv">Descargar CSV</button><button data-j="imprimir">Imprimir</button><button data-vista="nomina">Ir a nómina</button></div></header>
<form id="jrango" class="jt">
<label>Desde<input type="date" name="desde" required="required" value="{jornadas/@desde}"/></label>
<label>Hasta<input type="date" name="hasta" required="required" value="{jornadas/@hasta}"/></label>
<button class="primary" type="submit">Consultar</button>
<button type="button" data-j="actual">Quincena actual</button><button type="button" data-j="periodo">Quincena de nómina</button>
</form>
<p id="jmensaje" role="status"/>
<div class="metrics" id="jtotales"/>
<div class="jt">
<nav aria-label="Reporte de asistencia"><button data-j="diario">Jornadas</button><button data-j="incidencias">Incidencias</button><button data-j="resumen">Resumen por persona</button><button data-j="extras">Horas extra</button></nav>
<label>Buscar<input type="search" id="jbuscar" placeholder="Nombre, número, lugar o modalidad"/></label>
<label>Estado<select id="jestado"><option value="">Todos</option><option>Pendiente</option><option>Revisada</option><option>Completa</option><option>Descanso</option></select></label>
<button data-j="limpiar">Limpiar</button>
</div>
<div class="jtabla"><table><caption id="jcaption"/><thead/><tbody/></table></div>
<p id="jnota"/>
</section></article>
</xsl:template>
</xsl:stylesheet>
