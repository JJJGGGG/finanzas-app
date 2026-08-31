import { useEffect, useRef } from "react";
import { Animated, StyleSheet, Text, View } from "react-native";

type InitialLoadingBarProps = {
  state: string;
  percentage: number;
};

export default function InitialLoadingBar({ state, percentage }: InitialLoadingBarProps) {
  // Aseguramos que el porcentaje esté entre 0 y 100
  const validPercentage = Math.min(Math.max(percentage, 0), 100);
  
  // Animación suave para que la barra no dé saltos bruscos
  const animatedWidth = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(animatedWidth, {
      toValue: validPercentage,
      duration: 300, // Duración de la transición en milisegundos
      useNativeDriver: false, // Requerido para animar propiedades de diseño como el ancho
    }).start();
  }, [validPercentage]);

  // Convertimos el valor numérico en un porcentaje de ancho para los estilos
  const widthInterpolate = animatedWidth.interpolate({
    inputRange: [0, 100],
    outputRange: ["0%", "100%"],
  });

  return (
    <View style={styles.container}>
      {/* Contenedor gris de la barra (Fondo) */}
      <View style={styles.progressBarBackground}>
        {/* Barra de progreso activa (Animada) */}
        <Animated.View style={[styles.progressBarActive, { width: widthInterpolate }]} />
      </View>

      {/* Texto del estado debajo de la barra */}
      <Text style={styles.stateText}>
        {state} ({validPercentage}%)
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
    backgroundColor: "#ffffff", // Puedes cambiarlo según el tema de tu app
  },
  progressBarBackground: {
    width: "80%",
    height: 12,
    backgroundColor: "#e0e0e0",
    borderRadius: 6,
    overflow: "hidden", // Mantiene los bordes redondeados de la barra interna
    marginBottom: 12,   // Espacio entre la barra y el texto inferior
  },
  progressBarActive: {
    height: "100%",
    backgroundColor: "#007AFF", // Color azul estándar de iOS/Android
    borderRadius: 6,
  },
  stateText: {
    fontSize: 14,
    color: "#555555",
    fontWeight: "500",
    textAlign: "center",
  },
});