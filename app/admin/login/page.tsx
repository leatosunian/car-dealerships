import LoginForm from "@/components/admin/login/LoginForm";
import React from "react";
import { Metadata } from "next";
import { site } from "@/lib/site";
import { Mark } from "@/components/site/icons";

export const metadata: Metadata = {
  title: "Iniciar sesión",
};

// Login del panel: hoja grafito con el mensaje a un lado y el formulario al otro.
// En celular la hoja queda arriba y mas baja (ver .gf-login-sheet en grafito.css).
const Login = () => {
  return (
    <div className="gf-login">
      <section className="gf-login-sheet gf-rise">
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <Mark size={36} radius={10} bg="var(--mist)" />
            <span style={{ fontWeight: 600, fontSize: 16 }}>{site.fullName}</span>
          </div>
          <span style={{ fontSize: 13, color: "var(--fog)" }}>Panel interno</span>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>
          <h1>
            Todo el salón,
            <br />
            en una pantalla.
          </h1>
          <p style={{ margin: 0, maxWidth: 440, fontSize: 16, lineHeight: 1.55, color: "var(--fog)" }}>
            Stock, leads, presupuestos y cotizaciones del sitio. Lo mismo que ve el cliente en la web, del otro lado del mostrador.
          </p>
        </div>
      </section>
      <section className="gf-login-form">
        <LoginForm />
      </section>
    </div>
  );
};

export default Login;
