using System.Collections.Generic;

namespace ProjectWild.Core
{
    public enum MatchMode { Tag, Infection }
    public enum MatchPhase { Waiting, Countdown, Playing, Finished }
    public enum PlayerRole { Runner, Tagger }

    /// <summary>Authoritative tag and infection rules. Run this on whoever hosts the room.</summary>
    public class MatchRules
    {
        public float countdownSeconds = 5f;
        public float roundSeconds = 180f;
        public float immunitySeconds = 2f;

        public MatchMode Mode { get; private set; }
        public MatchPhase Phase { get; private set; } = MatchPhase.Waiting;
        public float TimeLeft { get; private set; }

        readonly Dictionary<int, PlayerRole> roles = new Dictionary<int, PlayerRole>();
        readonly Dictionary<int, float> immuneUntil = new Dictionary<int, float>();
        float clock;
        int firstTagger;

        public int PlayerCount => roles.Count;
        public PlayerRole RoleOf(int id) => roles.TryGetValue(id, out var r) ? r : PlayerRole.Runner;

        public void AddPlayer(int id)
        {
            if (!roles.ContainsKey(id)) roles.Add(id, PlayerRole.Runner);
        }

        public void RemovePlayer(int id)
        {
            if (!roles.Remove(id)) return;
            immuneUntil.Remove(id);
            if (Phase != MatchPhase.Playing && Phase != MatchPhase.Countdown) return;
            if (roles.Count < 2) { Phase = MatchPhase.Finished; return; }
            if (CountTaggers() == 0)
                foreach (var other in roles.Keys) { roles[other] = PlayerRole.Tagger; break; }
            CheckInfectionEnd();
        }

        /// <param name="chosenTagger">Picked by the host, so rules stay deterministic.</param>
        public bool Start(MatchMode mode, int chosenTagger)
        {
            if (roles.Count < 2 || !roles.ContainsKey(chosenTagger)) return false;
            Mode = mode;
            firstTagger = chosenTagger;
            foreach (var id in new List<int>(roles.Keys)) roles[id] = PlayerRole.Runner;
            immuneUntil.Clear();
            Phase = MatchPhase.Countdown;
            TimeLeft = countdownSeconds;
            return true;
        }

        public void Tick(float dt)
        {
            clock += dt;
            if (Phase != MatchPhase.Countdown && Phase != MatchPhase.Playing) return;
            TimeLeft -= dt;
            if (TimeLeft > 0f) return;
            if (Phase == MatchPhase.Countdown)
            {
                if (!roles.ContainsKey(firstTagger))
                    foreach (var id in roles.Keys) { firstTagger = id; break; }
                roles[firstTagger] = PlayerRole.Tagger;
                Phase = MatchPhase.Playing;
                TimeLeft = roundSeconds;
            }
            else
            {
                Phase = MatchPhase.Finished;
                TimeLeft = 0f;
            }
        }

        public bool TryTag(int tagger, int target)
        {
            if (Phase != MatchPhase.Playing || tagger == target) return false;
            if (!roles.ContainsKey(tagger) || !roles.ContainsKey(target)) return false;
            if (roles[tagger] != PlayerRole.Tagger || roles[target] != PlayerRole.Runner) return false;
            if (immuneUntil.TryGetValue(target, out float until) && clock < until) return false;
            roles[target] = PlayerRole.Tagger;
            if (Mode == MatchMode.Tag)
            {
                roles[tagger] = PlayerRole.Runner;
                immuneUntil[tagger] = clock + immunitySeconds; // no instant tag back
            }
            CheckInfectionEnd();
            return true;
        }

        int CountTaggers()
        {
            int n = 0;
            foreach (var r in roles.Values) if (r == PlayerRole.Tagger) n++;
            return n;
        }

        void CheckInfectionEnd()
        {
            if (Mode == MatchMode.Infection && Phase == MatchPhase.Playing && CountTaggers() == roles.Count)
                Phase = MatchPhase.Finished;
        }
    }
}
