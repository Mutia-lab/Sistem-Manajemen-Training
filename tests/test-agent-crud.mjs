import { createClient } from "@supabase/supabase-js";
import assert from "node:assert";

const supabaseUrl = "https://ncxfqjatmuqjxnogzpom.supabase.co";
const supabaseKey = "sb_publishable_2XgcAl59Qf9yI4tUzg1T8Q_MQZiOz4_";
const supabase = createClient(supabaseUrl, supabaseKey);

async function runTest() {
  console.log("=== TESTING AGENT MANUAL CRUD & CASCADE DELETION ===");

  const testEmpId = `TEST-${Date.now()}`;
  const initialName = "Agent Testing Automation";
  const updatedName = "Agent Testing Updated Manual";
  const updatedEmpId = `${testEmpId}-EDIT`;

  // 1. CREATE Agent
  console.log(`1. Testing manual agent creation (${testEmpId})...`);
  const { data: createdAgent, error: createErr } = await supabase
    .from("agents")
    .insert({
      employee_id: testEmpId,
      full_name: initialName,
      phone: "081299998888",
      email: "test.agent@example.com",
      employment_status: "active",
      notes: "Created during automated verification test",
    })
    .select("*")
    .single();

  if (createErr) {
    console.error("Create Agent Error:", createErr);
    process.exit(1);
  }
  assert.strictEqual(createdAgent.full_name, initialName);
  console.log("✓ Agent created successfully. ID:", createdAgent.id);

  // 2. UPDATE Agent Name & Employee ID manually
  console.log(`2. Testing manual update of full_name and employee_id...`);
  const { data: updatedAgent, error: updateErr } = await supabase
    .from("agents")
    .update({
      full_name: updatedName,
      employee_id: updatedEmpId,
      employment_status: "inactive",
    })
    .eq("id", createdAgent.id)
    .select("*")
    .single();

  if (updateErr) {
    console.error("Update Agent Error:", updateErr);
    process.exit(1);
  }
  assert.strictEqual(updatedAgent.full_name, updatedName);
  assert.strictEqual(updatedAgent.employee_id, updatedEmpId);
  assert.strictEqual(updatedAgent.employment_status, "inactive");
  console.log("✓ Agent full_name and employee_id updated successfully to:", updatedAgent.full_name, updatedAgent.employee_id);

  // 3. DELETE Agent and Dependent Records
  console.log(`3. Testing manual deletion of agent...`);
  // Sequence: attendance -> assignments -> training history -> agent
  await supabase.from("attendance").delete().eq("agent_id", createdAgent.id);
  await supabase.from("agent_team_assignments").delete().eq("agent_id", createdAgent.id);
  await supabase.from("agent_training_history").delete().eq("agent_id", createdAgent.id);

  const { error: deleteErr } = await supabase
    .from("agents")
    .delete()
    .eq("id", createdAgent.id);

  if (deleteErr) {
    console.error("Delete Agent Error:", deleteErr);
    process.exit(1);
  }
  console.log("✓ Agent deleted successfully.");

  // 4. VERIFY Agent is gone
  const { data: checkAgent } = await supabase
    .from("agents")
    .select("id")
    .eq("id", createdAgent.id)
    .maybeSingle();

  assert.strictEqual(checkAgent, null, "Agent should not exist after deletion");
  console.log("✓ Verified agent no longer exists in database.");

  console.log("\n>>> ALL AGENT MANUAL CRUD TESTS PASSED SUCCESSFULLY! <<<");
}

runTest().catch((e) => {
  console.error("Test execution failed:", e);
  process.exit(1);
});
