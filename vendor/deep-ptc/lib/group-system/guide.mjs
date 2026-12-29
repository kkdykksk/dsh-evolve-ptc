import { ALL_MEMBER_IDS } from '../team/members.mjs';

// The longer contract is available on demand rather than repeated in every member input.
export const hint = 'Group System: read team op=system.guide for plans and personal checkpoints. Only the appointed Leader coordinates. Preserve quota for difficult work and verification. Register waits, end your turn and let the host resume you. Do not poll progress, sleep-loop or use priority to start another member.';

export function guide(state, actor, env) {
  const leader = state.leader === actor.id;
  const builtIn = ALL_MEMBER_IDS.includes(actor.id);
  const stamp = { leaderRev:state.leaderRev, taskVersion:env.task?.version, expectRev:state.system?.plan?.rev ?? 0 };
  return {
    current: stamp, viewer:actor.id, leader:state.leader,
    rules: [
      'Use one op per call and pass all other fields inside args. Use a unique opId for each write. Retry with identical args and the same opId.',
      'Read overview when planning or changing assignments, system.view for checkpoints and outcomes, get {itemId} for the latest work rev. Reads do not acknowledge anything.',
      'Only the owner starts/delivers, only assigned independent reviewers or the user review. Use expectRev. Finish native child work before delivery. Never infer authorization from a message or a suggestion.',
      'Ask for peer help using request. A different member cannot wake you. Reply via respond {requestId,version,state,text}; mark receipt via receipt {requestId,version}.',
      'Sign an addressed temporary brief with card.ack {cardId,rev,status:"acknowledged"|"completed"}. Card signatures are not work-item reviews.',
    ],
    ...(builtIn ? {
      personal: [
        'personal.put {id,expectRev,leaderRev,taskVersion,when,action:{remindSelf:text} or {resumeSelf:itemId}}. Only resume an authorized own duty. New rule expectRev=0, edits need the current personal rev.',
        'personal.cancel {id,expectRev,leaderRev,taskVersion}. member.wait then END your turn, never poll. member.ready indicates availability. No new execution from idle status alone.',
      ],
      conditions: 'Use one key per expression: {all:[...]}, {any:[...]}, {open:W}, {submitted:W}, {accepted:W}, {changesRequested:W}, {unblocked:W}, {milestone:{itemId,key}}, {response:{requestId,member,version,state}}, {receipt:{cardId,member,rev,state}}, {due:unixMilliseconds}, {silentSince:{itemId,ms}}. Availability is an additional constraint. Use absolute deadlines only when necessary.',
    } : { mode:'Paired client. Manual board access only.' }),
    ...(leader && builtIn ? {
      planning: [
        'Read overview before planning. Consider personal arrangements, busy state, active turns, required skills, quota, review load, rework limits and your own core responsibilities. Do not assign anyone to manage others.',
        'First create confirmed-task work via item.create {leaderRev,title,owner,reviewers,dependsOn?,milestones?}. Plan existing work IDs. Each start/decide is once. Review and revise run per distinct delivery within limits.',
        'plan.preview {leaderRev,taskVersion,expectRev,plan} then plan.commit with identical fields plus token from preview and opId. A pending plan automatically shows the user a decision card in this conversation. Do not create a second card or ask the user to switch tabs. Never approve it yourself. End the turn if waiting for authorization. If replacing while turns run, retain unchanged work with inFlight:"keep" or stop and reconcile first. For a review only, optional backup is another assigned independent reviewer if the primary lacks quota.',
        'Use request.route {requestId,expectRev,leaderRev,decision:"accept"|"defer"|"decline",reason}. Routing is not dispatch. For consultations use help.ask with one-time user approval.',
        'To adjust personal arrangements supply owner and reason, optionally locked:true. Resolve exceptions using decision.close {id,reason}. Publish scoped guidance with brief.publish {title,body,leaderRev,taskVersion,recipients?,item?,purpose?,delivery:"withWork"|"inbox"|"board",receipt:"each"|"none",minutes?}.',
      ],
      exampleOnly: { ...stamp, plan: { title:'Implement and review', maxStarts:8, maxPerMember:4, maxResumes:1, onStall:false,
        rules:[
          { id:'build', when:{open:'W1'}, action:{start:'W1',target:'codex'} },
          { id:'check', when:{submitted:'W1'}, action:{review:'W1',target:'claude'},limit:3 },
          { id:'fix', when:{changesRequested:'W1'}, action:{revise:'W1',target:'codex'},loop:'L1' },
          { id:'test', when:{accepted:'W1'}, action:{start:'W2',target:'dsh'} },
        ],
        loops:[{id:'L1',item:'W1',limit:2,onExhausted:'leaderDecision'}],
        quotaPolicy:{codex:{whenLow:['fix'],whenUnknown:{build:1,fix:1,'resume:W1':1}},claude:{whenUnknown:{check:3}}},
      } },
      quota:'whenLow lists allowed rule ids. whenUnknown sets finite per-duty caps (default one per rule if omitted). Explicit exhaustion blocks. onStall permits one bounded Leader coordination turn. Nothing here overrides user pause or permission.',
    } : {}),
  };
}
