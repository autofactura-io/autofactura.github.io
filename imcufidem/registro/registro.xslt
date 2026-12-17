<xsl:stylesheet version="1.0" xmlns:xsl="http://www.w3.org/1999/XSL/Transform" xmlns="http://www.w3.org/1999/xhtml">
  <xsl:include href="/imcufidem/registro/campos.xslt?v=2026121616"/>
  <xsl:output method="xml" omit-xml-declaration="yes"/>
  <xsl:template match="/registro">
    <article id="autoregistro">
      <h1>Registro de instituciones</h1>
      <div id="registro-guardados" xo-static="self::*" aria-live="polite"></div>
      <p class="estado" role="status" id="registro-resultado" hidden="hidden"></p>
      <xsl:apply-templates select="." mode="registro-emisor">
        <xsl:with-param name="captura" select="true()"/>
        <xsl:with-param name="contacto" select="true()"/>
      </xsl:apply-templates>
    </article>
  </xsl:template>
</xsl:stylesheet>
