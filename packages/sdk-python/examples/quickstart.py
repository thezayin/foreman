import os

from foreman_sdk import (
    ForemanClient,
    ForemanConfig,
    ForemanMcpClient,
    ForemanPolicyBlockedError,
    ForemanPolicyHoldError,
)


def main() -> None:
    agent_token = os.environ.get("AGENT_TOKEN", "")
    if not agent_token:
        raise SystemExit("Set AGENT_TOKEN=fm_agt_... before running examples/quickstart.py")

    config = ForemanConfig(
        agent_token=agent_token,
        gateway_base_url=os.environ.get("FOREMAN_GATEWAY_URL", "http://localhost:8080"),
        control_plane_base_url=os.environ.get("FOREMAN_CP_URL", "http://localhost:8000"),
    )

    with ForemanClient(config) as client:
        allowed = client.post(
            "/v1/payouts",
            json_body={
                "tool_name": "create_payout",
                "amount": 250,
                "estimated_cost_usd": 0.02,
            },
        )
        print("ALLOW response:", allowed.status_code, allowed.json_data)

        try:
            client.post(
                "/v1/payouts",
                json_body={
                    "tool_name": "create_payout",
                    "amount": 6200,
                    "estimated_cost_usd": 0.02,
                },
            )
        except ForemanPolicyHoldError as hold_err:
            print("HOLD triggered:", hold_err.ticket_id, hold_err.message)

        mcp = ForemanMcpClient(client)
        try:
            mcp.call_tool("delete_customer", {"customer_id": "cus_123"})
        except ForemanPolicyBlockedError as block_err:
            print("BLOCK triggered:", block_err.code, block_err.message)


if __name__ == "__main__":
    main()
