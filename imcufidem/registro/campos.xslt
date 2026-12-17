<xsl:stylesheet version="1.0" xmlns:xsl="http://www.w3.org/1999/XSL/Transform" xmlns="http://www.w3.org/1999/xhtml" xmlns:xo="http://panax.io/xover" exclude-result-prefixes="xo">
  <xsl:template match="registro|formulario" mode="registro-emisor">
    <xsl:param name="disponibles"/>
    <xsl:param name="captura" select="false()"/>
    <xsl:param name="contacto" select="false()"/>
    <form xo-static="self::*" xo-scope="{@xo:id}" id="registro-emisor" method="post" autocomplete="off">
      <xsl:if test="$contacto">
        <fieldset>
          <xsl:if test="not($disponibles or $captura)"><xsl:attribute name="disabled">disabled</xsl:attribute></xsl:if>
          <legend>Institución y administrador del sistema</legend>
          <div class="registro-campos">
            <label for="registro-cliente">Nombre del cliente o institución
              <input type="text" id="registro-cliente" name="cliente" xo-slot="cliente" value="{@cliente}" required="required" maxlength="120"/>
            </label>
            <label for="registro-correo">Correo del administrador del sistema
              <input type="email" id="registro-correo" name="correo" xo-slot="correo" value="{@correo}" required="required" maxlength="254" aria-describedby="registro-contacto"/>
            </label>
          </div>
          <small id="registro-contacto">La cuenta asociada a este correo administrará el sistema de la institución una vez que se verifique el correo y se apruebe el registro.</small>
        </fieldset>
      </xsl:if>
      <xsl:if test="$captura">
        <fieldset>
          <legend>Documento fiscal</legend>
          <div class="registro-campos">
            <label for="registro-pdf" class="registro-archivo">
              <span>Documento PDF · hasta 2 MB</span>
              <span class="archivo-boton">Seleccionar archivo</span>
              <span id="registro-fichero">O arrastra el PDF a la página</span>
              <input type="file" name="documento" xo-slot="documento" required="required" id="registro-pdf" accept=".pdf,application/pdf">
              </input>
            </label>
            <label for="registro-tipo">Tipo de documento
              <select name="tipo" xo-slot="tipo" value="{@tipo}" id="registro-tipo" required="required">
                <option value="">Selecciona el tipo de documento</option>
                <option value="CSF"><xsl:if test="@tipo='CSF'"><xsl:attribute name="selected">selected</xsl:attribute></xsl:if>Constancia de situación fiscal (CSF)</option>
                <option value="CIF"><xsl:if test="@tipo='CIF'"><xsl:attribute name="selected">selected</xsl:attribute></xsl:if>Cédula de identificación fiscal (CIF)</option>
              </select>
            </label>
          </div>
          <div id="registro-soltar" hidden="hidden">Suelta aquí tu constancia o cédula fiscal</div>
          <small role="status" id="registro-lectura">Revisa los datos que se detecten y completa los que falten.</small>
        </fieldset>
      </xsl:if>
      <fieldset>
        <xsl:if test="not($disponibles or $captura)"><xsl:attribute name="disabled">disabled</xsl:attribute></xsl:if>
        <legend>Datos fiscales</legend>
        <div class="registro-campos">
          <xsl:choose>
            <xsl:when test="$captura">
              <label for="registro-rfc">RFC de persona física o moral
                <input id="registro-rfc" name="rfc" xo-slot="rfc" value="{@rfc}" type="text" minlength="12" maxlength="13" required="required" spellcheck="false" autocapitalize="characters"/>
              </label>
            </xsl:when>
            <xsl:otherwise>
              <label for="registro-rfc">RFC de persona física o moral
                <select id="registro-rfc" name="rfc" xo-slot="rfc" value="{@rfc}" required="required">
                  <option value=""><xsl:choose><xsl:when test="$disponibles">Selecciona un RFC</xsl:when><xsl:otherwise>Sin RFC disponibles</xsl:otherwise></xsl:choose></option>
                  <xsl:for-each select="$disponibles">
                    <xsl:sort select="@rfc"/>
                    <option value="{@rfc}"><xsl:if test="@rfc=../formulario/@rfc"><xsl:attribute name="selected">selected</xsl:attribute></xsl:if><xsl:value-of select="@rfc"/><xsl:if test="@nombre"> · <xsl:value-of select="@nombre"/></xsl:if></option>
                  </xsl:for-each>
                </select>
              </label>
            </xsl:otherwise>
          </xsl:choose>
          <label for="registro-nombre">Nombre completo o razón social según la constancia
            <input id="registro-nombre" type="text" name="nombre" xo-slot="nombre" value="{@nombre}" maxlength="200" required="required"/>
          </label>
          <div class="campo-registro">
            <label for="registro-regimen">Clave del régimen fiscal
              <input id="registro-regimen" type="text" name="regimen" xo-slot="regimen" value="{@regimen}" inputmode="numeric" maxlength="3" pattern="[0-9]{{3}}" required="required"/>
            </label>
            <div id="registro-regimenes" hidden="hidden"></div>
            <small id="registro-opciones" role="status"></small>
          </div>
          <label for="registro-cp">Código postal fiscal
            <input id="registro-cp" type="text" name="cp" xo-slot="cp" value="{@cp}" inputmode="numeric" maxlength="5" pattern="[0-9]{{5}}" required="required"/>
          </label>
        </div>
      </fieldset>
      <fieldset>
        <xsl:if test="not($disponibles or $captura)"><xsl:attribute name="disabled">disabled</xsl:attribute></xsl:if>
        <legend>Revisión y autorización</legend>
        <label class="registro-autoriza"><input type="checkbox" name="autoriza" xo-slot="autoriza" value="1" required="required">
            <xsl:if test="@autoriza='1'"><xsl:attribute name="checked">checked</xsl:attribute></xsl:if>
          </input>
          <span>Como titular o representante autorizado, autorizo a Autofactura a revisar estos datos y documentos para tramitar <xsl:choose><xsl:when test="$contacto">el registro de la institución y contactarme sobre la solicitud.</xsl:when><xsl:otherwise>el vínculo del emisor con la institución.</xsl:otherwise></xsl:choose></span>
        </label>
      </fieldset>
      <div role="alert" id="registro-error"></div>
      <div class="registro-acciones">
        <details id="aviso-privacidad">
          <summary>Aviso de privacidad de Autofactura</summary>
          <p>Autofactura recibe los datos fiscales y el documento adjunto para revisar la solicitud. El acceso a los documentos está restringido.</p>
          <xsl:if test="$contacto"><p>El correo identifica al administrador propuesto y se usa para dar seguimiento a la solicitud.</p></xsl:if>
        </details>
        <button type="submit" class="primary" disabled="disabled">Enviar solicitud</button>
      </div>
    </form>
  </xsl:template>
</xsl:stylesheet>
