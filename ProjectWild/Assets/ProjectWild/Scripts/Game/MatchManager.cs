using System;
using System.Collections.Generic;
using ProjectWild.Core;
using UnityEngine;

namespace ProjectWild.Game
{
    /// <summary>
    /// Host side tag and infection referee. Takes hand and body positions from any source, so it
    /// works with a network layer once one is chosen. No networking is implemented yet.
    /// </summary>
    public class MatchManager : MonoBehaviour
    {
        public float tagReach = 0.4f;

        public readonly MatchRules Rules = new MatchRules();
        public event Action<int, int> Tagged;

        readonly Dictionary<int, Vector3> bodies = new Dictionary<int, Vector3>();

        public void Join(int id) => Rules.AddPlayer(id);

        public void Leave(int id)
        {
            Rules.RemovePlayer(id);
            bodies.Remove(id);
        }

        public void ReportBody(int id, Vector3 position) => bodies[id] = position;

        public void ReportHand(int id, Vector3 hand)
        {
            if (Rules.Phase != MatchPhase.Playing || Rules.RoleOf(id) != PlayerRole.Tagger) return;
            int target = -1;
            foreach (var pair in bodies)
                if (pair.Key != id && (pair.Value - hand).sqrMagnitude <= tagReach * tagReach) { target = pair.Key; break; }
            if (target >= 0 && Rules.TryTag(id, target)) Tagged?.Invoke(id, target);
        }

        void Update() => Rules.Tick(Time.deltaTime);
    }
}
