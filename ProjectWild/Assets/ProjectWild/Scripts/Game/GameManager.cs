using ProjectWild.Creatures;
using ProjectWild.Player;
using UnityEngine;

namespace ProjectWild.Game
{
    /// <summary>Local session state: which creature the player wears, and the player's identity.</summary>
    public class GameManager : MonoBehaviour
    {
        const string CreatureKey = "wild.creature";

        public VRPlayerController player;
        public CreatureDefinition[] creatures;

        public PlayerState Local { get; private set; }

        void Awake()
        {
            Local = new PlayerState { id = 1, displayName = "Wild", isLocal = true, creature = PlayerPrefs.GetInt(CreatureKey, 0) };
        }

        void Start() => Choose(Local.creature);

        public void Choose(int index)
        {
            if (player == null || creatures == null || creatures.Length == 0) return;
            index = Mathf.Clamp(index, 0, creatures.Length - 1);
            Local.creature = index;
            PlayerPrefs.SetInt(CreatureKey, index);
            player.CreatureId = (byte)index;   // so other players (and the mirror) see the WILD you picked
            Dress(player.leftHand, creatures[index]);
            Dress(player.rightHand, creatures[index]);
        }

        static void Dress(VRHandController hand, CreatureDefinition d)
        {
            if (hand == null || hand.visual == null || d == null) return;
            for (int i = hand.visual.childCount - 1; i >= 0; i--) Destroy(hand.visual.GetChild(i).gameObject);
            CreatureAppearance.BuildPaw(hand.visual, d);
        }
    }
}
