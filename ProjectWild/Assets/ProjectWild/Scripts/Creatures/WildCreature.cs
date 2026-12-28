using UnityEngine;

namespace ProjectWild.Creatures
{
    /// <summary>A WILD in the world: a display character or a remote player's avatar.</summary>
    [RequireComponent(typeof(CreatureAppearance), typeof(CreatureAnimation))]
    public class WildCreature : MonoBehaviour
    {
        public CreatureDefinition definition;

        public CreatureAppearance Appearance { get; private set; }
        public CreatureAnimation Animation { get; private set; }

        void Awake()
        {
            Appearance = GetComponent<CreatureAppearance>();
            Animation = GetComponent<CreatureAnimation>();
            if (definition != null) Apply(definition);
        }

        public void Apply(CreatureDefinition d)
        {
            definition = d;
            Appearance.Build(d);
            Animation.Bind(Appearance);
        }
    }
}
