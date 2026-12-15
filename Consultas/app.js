    // La página de envío nunca muestra estados ni diagnósticos de OneSignal.
    // Las incidencias, si las hay, se gestionan exclusivamente en la bandeja interna.
    const success=$("#success");
    $("#consultForm").classList.add("hidden"); success.classList.remove("hidden"); window.scrollTo({top:0,behavior:"smooth"});
  }catch(err){alert(err.message||"No se ha podido enviar. Inténtalo de nuevo.");}
  finally{btn.disabled=false;btn.innerHTML='Enviar consulta <span>→</span>';}
});
