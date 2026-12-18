import { useState } from "react"
import { agentAvatarUrl, DEFAULT_AGENT_NAME, useAgentIdentity } from "./agent-identity"

/** Molfar's face: the built-in agent's avatar, round. The user's own portrait (Settings > Molfar)
 *  comes first; without one, or when it fails to load, the 128 px file serves: a static file of the
 *  shell, the agent page loads the same one. */
export function MolfarAvatar(props: { size: number }) {
  const identity = useAgentIdentity()
  const custom = agentAvatarUrl(identity)
  const [failedUrl, setFailedUrl] = useState<string | null>(null)
  const src = custom && failedUrl !== custom ? custom : "/client/molfar-128.webp"
  return (
    <img
      src={src}
      alt={identity.name ?? DEFAULT_AGENT_NAME}
      onError={() => {
        if (custom) setFailedUrl(custom)
      }}
      width={props.size}
      height={props.size}
      className="shrink-0 rounded-full object-cover ring-1 ring-line"
      style={{ width: `${props.size}px`, height: `${props.size}px` }}
    />
  )
}
