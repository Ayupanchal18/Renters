import type { PropsWithChildren } from "react";
import type { StyleProp, TextStyle, ViewStyle } from "react-native";
import Button from "./Button";

type AppButtonProps = PropsWithChildren<{
  onPress: () => void;
  variant?: "primary" | "secondary";
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  disabled?: boolean;
  loading?: boolean;
}>;

export default function AppButton({
  onPress,
  children,
  variant = "primary",
  style,
  textStyle,
  disabled,
  loading,
}: AppButtonProps) {
  return (
    <Button
      onPress={onPress}
      variant={variant}
      disabled={disabled}
      loading={loading}
      style={style}
      textStyle={textStyle}
    >
      {children}
    </Button>
  );
}
