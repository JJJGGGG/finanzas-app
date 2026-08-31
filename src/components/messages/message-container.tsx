import { Message } from "@/hooks/agent/agent-context"
import { Text, View } from "react-native"

type MessageContainerProps = {
  message: Message
}

export function MessageContainer({message}: MessageContainerProps) {
  return <View>
    <Text>{message.role}</Text>
    <Text>{message.content}</Text>
  </View>
}