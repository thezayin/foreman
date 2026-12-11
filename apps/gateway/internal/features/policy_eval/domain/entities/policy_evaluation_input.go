package entities

import "encoding/json"

type PolicyEvaluationInput struct {
	TenantID     string
	AgentID      string
	AgentName    string
	TeamName     string
	TargetSystem string
	ToolName     string
	Method       string
	Path         string
	Payload      map[string]any
}

func (in PolicyEvaluationInput) ToRegoInputMap() map[string]any {
	payload := in.Payload
	if payload == nil {
		payload = map[string]any{}
	}
	return map[string]any{
		"tenant_id":     in.TenantID,
		"agent_id":      in.AgentID,
		"agent_name":    in.AgentName,
		"team_name":     in.TeamName,
		"target_system": in.TargetSystem,
		"tool_name":     in.ToolName,
		"method":        in.Method,
		"path":          in.Path,
		"payload":       payload,
	}
}

func ExtractToolAndPayload(path string, rawBody []byte) (string, map[string]any) {
	toolName := path
	payload := map[string]any{}

	if len(rawBody) == 0 {
		return toolName, payload
	}

	var parsed map[string]any
	if err := json.Unmarshal(rawBody, &parsed); err != nil || parsed == nil {
		return toolName, payload
	}

	for k, v := range parsed {
		payload[k] = v
	}

	if explicitTool, ok := parsed["tool_name"].(string); ok && explicitTool != "" {
		toolName = explicitTool
	} else if shortTool, ok := parsed["tool"].(string); ok && shortTool != "" {
		toolName = shortTool
	}

	if paramsRaw, ok := parsed["params"].(map[string]any); ok {
		if mcpName, ok := paramsRaw["name"].(string); ok && mcpName != "" {
			toolName = mcpName
		}
		if argsRaw, ok := paramsRaw["arguments"].(map[string]any); ok {
			for k, v := range argsRaw {
				payload[k] = v
			}
		}
	}

	return toolName, payload
}
