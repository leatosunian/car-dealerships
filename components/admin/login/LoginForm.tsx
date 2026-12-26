"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import React, { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Eye, EyeOff } from "lucide-react";
import LoaderFullscreen from "../LoaderFullscreen";

const formSchema = z.object({
  username: z.string().min(2, { message: "Ingresá un usuario válido." }),
  password: z.string().min(4, { message: "Ingresá una contraseña válida." }),
});

type Values = z.infer<typeof formSchema>;

// Formulario de ingreso. La validacion sigue siendo la misma de antes (zod con minimo de
// 2 caracteres en usuario y 4 en contraseña) y el login va contra el provider de credenciales
// de next-auth. Lo nuevo es el armado visual, el aviso de Bloq Mayus y el sacudon cuando falla.
const LoginForm = () => {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const [show, setShow] = useState(false);
  const [caps, setCaps] = useState(false);
  // Cada vez que falla el login sube este numero. Se usa como key de la animacion del form
  // asi el sacudon se repite en cada intento y no solo la primera vez.
  const [shake, setShake] = useState(0);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<Values>({
    resolver: zodResolver(formSchema),
    defaultValues: { username: "", password: "" },
  });

  async function onSubmit(values: Values) {
    setLoading(true);
    setError(false);
    try {
      const login = await signIn("credentials", {
        username: values.username,
        password: values.password,
        redirect: false,
      });
      if (login?.ok) {
        // Se deja el loader prendido: lo saca solo el cambio de pantalla al llegar al inicio.
        router.push("/admin/dashboard");
        return;
      }
      setLoading(false);
      setError(true);
      setShake((n) => n + 1);
    } catch (err) {
      console.error(err);
      setLoading(false);
      setError(true);
      setShake((n) => n + 1);
    }
  }

  // getModifierState avisa si Bloq Mayus esta prendido en el momento de la tecla.
  // Se chequea en cada tecla del campo contraseña porque es el unico lugar donde importa.
  function checkCaps(e: React.KeyboardEvent<HTMLInputElement>) {
    setCaps(e.getModifierState && e.getModifierState("CapsLock"));
  }

  return (
    <>
      <motion.form
        key={shake}
        onSubmit={handleSubmit(onSubmit)}
        noValidate
        style={{ width: "100%", maxWidth: 400, display: "flex", flexDirection: "column", gap: 26 }}
        initial={shake ? { x: 0 } : { opacity: 0, y: 12 }}
        // El sacudon son 5 posiciones en x que van achicandose, como cuando un form de macOS rechaza la clave.
        animate={shake ? { x: [0, -10, 9, -6, 3, 0] } : { opacity: 1, y: 0 }}
        transition={shake ? { duration: 0.42 } : { duration: 0.45, delay: 0.1, ease: [0.2, 0.7, 0.2, 1] }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <h2 style={{ margin: 0, fontSize: 32, fontWeight: 600, letterSpacing: "-0.02em" }}>Iniciar sesión</h2>
          <p style={{ margin: 0, fontSize: 15, color: "var(--muted)" }}>Entrá con el usuario que te dio el administrador.</p>
        </div>

        <AnimatePresence>
          {error && (
            <motion.p
              role="alert"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="gf-note"
              style={{ margin: 0, background: "var(--bad-bg)", color: "var(--bad)", overflow: "hidden" }}
            >
              Usuario o contraseña incorrectos.
            </motion.p>
          )}
        </AnimatePresence>

        <div className="gf-field">
          <label htmlFor="username">Usuario</label>
          <input
            id="username"
            className="gf-input"
            type="text"
            autoComplete="username"
            autoFocus
            aria-invalid={!!errors.username}
            {...register("username")}
          />
          {errors.username && <span className="err">{errors.username.message}</span>}
        </div>

        <div className="gf-field">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 8 }}>
            <label htmlFor="password">Contraseña</label>
            <AnimatePresence>
              {caps && (
                <motion.span
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  style={{ fontSize: 12, color: "var(--warn)", background: "var(--warn-bg)", padding: "3px 8px", borderRadius: 6 }}
                >
                  Bloq Mayús activado
                </motion.span>
              )}
            </AnimatePresence>
          </div>
          <div style={{ position: "relative" }}>
            <input
              id="password"
              className="gf-input"
              type={show ? "text" : "password"}
              autoComplete="current-password"
              aria-invalid={!!errors.password}
              style={{ paddingRight: 56 }}
              onKeyUp={checkCaps}
              onKeyDown={checkCaps}
              {...register("password")}
            />
            <button
              type="button"
              className="gf-icon-btn"
              aria-label={show ? "Ocultar contraseña" : "Mostrar contraseña"}
              onClick={() => setShow((s) => !s)}
              style={{ position: "absolute", right: 4, top: 4, width: 44, height: 44 }}
            >
              {show ? <EyeOff size={19} /> : <Eye size={19} />}
            </button>
          </div>
          {errors.password && <span className="err">{errors.password.message}</span>}
        </div>

        <button type="submit" className="gf-btn dark" style={{ height: 56, fontSize: 16, fontWeight: 600 }} disabled={loading}>
          Ingresar
          <ArrowRight size={18} aria-hidden="true" />
        </button>

        <p style={{ margin: 0, fontSize: 13, lineHeight: 1.5, color: "var(--muted)", borderTop: "1px solid var(--edge)", paddingTop: 20 }}>
          ¿Te olvidaste la contraseña? No hay recuperación por mail: la cambia un administrador desde Empleados.
        </p>
      </motion.form>

      <AnimatePresence>{loading && <LoaderFullscreen key="fs" label="Entrando al panel" />}</AnimatePresence>
    </>
  );
};

export default LoginForm;
