<xsl:stylesheet version="1.0" xmlns:xsl="http://www.w3.org/1999/XSL/Transform"
 xmlns:factura="http://panax.io/widget/factura" xmlns="http://www.w3.org/1999/xhtml" exclude-result-prefixes="factura">
<xsl:import href="/imcufidem/widgets/cfdi/cfdi.xslt"/>
<xsl:template name="recibos">
  <xsl:variable name="lista" select="pago[not(../@grupo='marcados') or contains(../@marcas,concat(' ',@id,' '))]"/>
  <div class="receipt-controls non-printable">
    <button type="button" data-vista="nomina">Volver a nómina</button>
    <label><xsl:choose><xsl:when test="@grupo='marcados'">Pagos marcados</xsl:when><xsl:otherwise>Persona y plaza</xsl:otherwise></xsl:choose>
      <select id="recibo-persona"><xsl:for-each select="$lista">
        <option value="{@id}"><xsl:if test="@id=../@seleccion"><xsl:attribute name="selected">selected</xsl:attribute></xsl:if>
          <xsl:value-of select="concat(@numero,' · ',@nombre,' — ',@puesto)"/>
        </option>
      </xsl:for-each></select>
    </label>
    <div class="receipt-step">
      <button type="button" data-step="-1" aria-label="Recibo anterior">‹</button>
      <span id="recibo-pos"><xsl:value-of select="count($lista[following-sibling::pago[@id=../@seleccion]])+1"/> de <xsl:value-of select="count($lista)"/></span>
      <button type="button" data-step="1" aria-label="Recibo siguiente">›</button>
    </div>
    <button type="button" id="imprimir" class="primary">Imprimir vista previa</button>
  </div>
  <xsl:choose><xsl:when test="$lista[@id=../@seleccion]"><xsl:apply-templates select="$lista[@id=../@seleccion]" mode="factura:widget"/></xsl:when>
  <xsl:otherwise><p>No hay pagos disponibles para este periodo.</p></xsl:otherwise></xsl:choose>
</xsl:template>

<!-- Adaptador de solo lectura. Un pago histórico no es un CFDI certificado. -->
<xsl:template match="pago" mode="factura:widget">
 <xsl:variable name="periodo" select="../periodo[@inicio=../@periodo]"/>
 <section id="recibo-nomina" class="xover-widget xover-widget-cfdi cfdi-reference receipt" data-widget="widgets/cfdi" aria-label="Vista previa del recibo de nómina">
  <div class="receipt-heading">
    <img src="/imcufidem/assets/logotype.png" alt="IMCUFIDEM"/>
    <div><strong>Instituto Municipal de Cultura Física y Deporte de Metepec</strong><h2>Recibo de nómina</h2></div>
    <span>Vista previa<br/>Sin valor fiscal</span>
  </div>
  <div class="receipt-period">
    <div>Periodo de pago<b><xsl:value-of select="../@periodo"/> — <xsl:value-of select="$periodo/@fin"/></b></div>
    <div>Fecha de pago<b><xsl:choose><xsl:when test="@fecha"><xsl:value-of select="@fecha"/></xsl:when><xsl:otherwise>Sin registrar</xsl:otherwise></xsl:choose></b></div>
    <div>Días pagados<b><xsl:choose><xsl:when test="number(@dias)=number(@dias)"><xsl:value-of select="format-number(@dias,'0.##')"/></xsl:when><xsl:otherwise>—</xsl:otherwise></xsl:choose></b></div>
  </div>
  <div class="receipt-person">
    <strong><xsl:value-of select="@nombre"/></strong><span>N.º <xsl:value-of select="@numero"/></span>
  </div>
  <div class="receipt-info">
    <div>
      <xsl:call-template name="cfdi-field"><xsl:with-param name="label">RFC</xsl:with-param><xsl:with-param name="value" select="@rfc"/></xsl:call-template>
      <xsl:call-template name="cfdi-field"><xsl:with-param name="label">CURP</xsl:with-param><xsl:with-param name="value" select="@curp"/></xsl:call-template>
      <xsl:call-template name="cfdi-field"><xsl:with-param name="label">CP fiscal</xsl:with-param><xsl:with-param name="value" select="@cp"/></xsl:call-template>
    </div>
    <div>
      <xsl:call-template name="cfdi-field"><xsl:with-param name="label">Puesto</xsl:with-param><xsl:with-param name="value" select="@puesto"/></xsl:call-template>
      <xsl:call-template name="cfdi-field"><xsl:with-param name="label">Adscripción</xsl:with-param><xsl:with-param name="value" select="@area"/></xsl:call-template>
      <xsl:call-template name="cfdi-field"><xsl:with-param name="label">Tipo de empleado</xsl:with-param><xsl:with-param name="value" select="@tipo"/></xsl:call-template>
    </div>
  </div>
  <div class="receipt-lines">
    <xsl:call-template name="recibo-grupo"><xsl:with-param name="label">Percepciones</xsl:with-param><xsl:with-param name="items" select="percepcion"/><xsl:with-param name="total" select="@percepciones"/></xsl:call-template>
    <xsl:call-template name="recibo-grupo"><xsl:with-param name="label">Deducciones</xsl:with-param><xsl:with-param name="items" select="deduccion"/><xsl:with-param name="total" select="@deducciones"/></xsl:call-template>
  </div>
  <div class="receipt-net"><span>Neto a pagar <small>MXN</small></span><strong><xsl:call-template name="recibo-monto"><xsl:with-param name="m" select="@neto"/></xsl:call-template></strong></div>
  <xsl:if test="not(@dias) or not(@fecha) or not(normalize-space(@rfc)) or not(normalize-space(@curp)) or not(normalize-space(@cp))"><p class="receipt-warn">Hay datos de pago o identificación pendientes de revisión.</p></xsl:if>
  <div class="receipt-note">Vista previa con datos de la quincena. No acredita el pago ni sustituye al CFDI timbrado.</div>
 </section>
</xsl:template>
<xsl:template name="recibo-monto">
 <xsl:param name="m"/>
 <xsl:choose><xsl:when test="number($m)=number($m)">$<xsl:call-template name="cfdi-money"><xsl:with-param name="value" select="$m"/></xsl:call-template></xsl:when><xsl:otherwise>—</xsl:otherwise></xsl:choose>
</xsl:template>
<xsl:template name="recibo-grupo">
 <xsl:param name="label"/><xsl:param name="items"/><xsl:param name="total"/>
 <div class="receipt-group">
  <h3><xsl:value-of select="$label"/></h3>
  <xsl:choose>
   <xsl:when test="$items and round(sum($items/@importe)*100)=round(number($total)*100)">
    <xsl:for-each select="$items"><div class="receipt-line"><span><xsl:value-of select="@concepto"/></span><span><xsl:call-template name="recibo-monto"><xsl:with-param name="m" select="@importe"/></xsl:call-template></span></div></xsl:for-each>
   </xsl:when>
   <xsl:when test="number($total)=0 and not($items)"><p>Sin movimientos</p></xsl:when>
   <xsl:otherwise><p>Desglose no disponible para este pago.</p></xsl:otherwise>
  </xsl:choose>
  <div class="receipt-sum"><span>Total de <xsl:value-of select="translate($label,'PD','pd')"/></span><strong><xsl:call-template name="recibo-monto"><xsl:with-param name="m" select="$total"/></xsl:call-template></strong></div>
 </div>
</xsl:template>
</xsl:stylesheet>
