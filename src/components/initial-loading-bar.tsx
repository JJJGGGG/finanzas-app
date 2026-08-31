import { Text, View } from "react-native"

type InitialLoadingBarProps = {
  state: string,
  percentage: number
}

export default function InitialLoadingBar({state, percentage}: InitialLoadingBarProps) {
  return <View><Text>{state} {percentage}</Text></View>
}