using ProjectWild.Core;
using UnityEngine;

namespace ProjectWild.Player
{
    [CreateAssetMenu(menuName = "Project Wild/Movement Config")]
    public class MovementConfig : ScriptableObject
    {
        public LocomotionSettings settings = new LocomotionSettings();
    }
}
